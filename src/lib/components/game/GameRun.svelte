<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import RaceTrack, { type TrackCar } from '../race/RaceTrack.svelte';
	import RaceCar from '../race/RaceCar.svelte';
	import HintVisual from '../race/HintVisual.svelte';
	import Icon from '../Icon.svelte';
	import IconButton from '../IconButton.svelte';
	import Trophy from '../Trophy.svelte';
	import Confetti from '../Confetti.svelte';
	import Stopwatch from '../Stopwatch.svelte';
	import RocketStage from '../rocket/RocketStage.svelte';
	import AlienPhoto from '../rocket/AlienPhoto.svelte';
	import MazeStage from '../maze/MazeStage.svelte';
	import MazeCertificate from '../maze/MazeCertificate.svelte';
	import ScenarioIcon from './ScenarioIcon.svelte';
	import { MODE_LABEL, TROPHY_WON, clock, clockPrecise, trophyFor } from '#lib/domain/modes.ts';
	import { SCENARIOS, awardFor, type GameScenario } from '#lib/domain/scenarios.ts';
	import { MAZE_WORLDS, buildMaze, walk, type Branch } from '#lib/domain/maze.ts';
	import { alienById } from '#lib/domain/aliens.ts';
	import { speak, speechBroken, speechSilent, stopSpeaking } from '#lib/client/speech.ts';
	import { sounds } from '#lib/client/sound.ts';
	import { unlockMedia } from '#lib/client/media.ts';
	import { newActionId, sendAction } from '#lib/client/runApi.ts';
	import type { RunPayload } from '#lib/server/services/runs.ts';
	import type { Feedback } from '#lib/domain/run/engine.ts';
	import type { Presentation, PresentationPart } from '#lib/domain/formats/types.ts';
	import { PLACE_COLOR_HEX, digitPlaces, type Place } from '#lib/domain/colors.ts';

	interface Props {
		initial: RunPayload;
		setName: string;
		car: { model: string; color: string };
		name: string;
		/** Back to the start screen for a new run. */
		onrestart: () => void;
	}

	let { initial, setName, car, name, onrestart }: Props = $props();

	// svelte-ignore state_referenced_locally
	let payload = $state<RunPayload>(initial);
	let input = $state('');
	let busy = $state(false);
	let message = $state<{ kind: 'good' | 'info' | 'warn'; text: string } | null>(null);
	let lastWrong = $state<string | null>(null);
	let confirmExit = $state(false);
	let showFailed = $state(false);
	let problem = $state<{ kind: 'offline' | 'expired' | 'server'; text: string } | null>(null);

	const view = $derived(payload.view);
	const cur = $derived(view.current);
	/** The expression split at its line breaks (a decomposition as a new equation has two lines). */
	function linesOf(parts: PresentationPart[]): PresentationPart[][] {
		const out: PresentationPart[][] = [[]];
		for (const p of parts) {
			if (p.kind === 'break') out.push([]);
			else out[out.length - 1].push(p);
		}
		return out;
	}
	const settings = $derived(payload.settings);
	// reading aloud is only offered where there is text; plain equations and numbers are not read
	const taskHasText = $derived(!cur?.flash && !!cur?.presentation.question?.trim());
	/**
	 * Quick recognition: `ready` (waiting for "Zeigen"), `flash` (picture visible), `answer`
	 * (picture gone), `revealed` (picture stays after a mistake). The picture is hidden here, not
	 * only by the server, so that it disappears exactly after the display time.
	 */
	const flashPhase = $derived.by(() => {
		const f = cur?.flash;
		if (!f) return null;
		if (f.phase === 'flash') return now - receivedAt < f.remainingMs ? 'flash' : 'answer';
		return f.phase;
	});
	const veiled = $derived(!!cur?.flash && flashPhase !== 'answer');
	const placeKey = $derived({
		ones: settings.colorOnes,
		tens: settings.colorTens,
		hundreds: settings.colorHundreds,
		thousands: settings.colorThousands
	} satisfies Record<Place, keyof typeof PLACE_COLOR_HEX>);
	const calm = $derived(settings.calm);
	const mode = $derived(view.mode);
	const scenario = $derived<GameScenario>(payload.scenario ?? 'race');
	const T = $derived(SCENARIOS[scenario].texts);
	/** Prize of a finished run in this game (photo, certificate or trophy). */
	const awardKind = $derived(view.status === 'finished' ? awardFor(scenario, mode) : null);
	const award = $derived(payload.award);
	const lostToClock = $derived(mode === 'time' && view.status === 'timeUp');
	const trophyKind = $derived(
		scenario === 'race' && view.status === 'finished' ? trophyFor(mode) : null
	);
	const best = $derived(payload.best);
	const newRecord = $derived(
		mode === 'record' &&
			view.status === 'finished' &&
			!!view.result &&
			!!best &&
			view.result.durationMs < best.durationMs
	);

	// Height of everything above the keypad only ever grows during a race, so the keypad stays put.
	let upperHeight = $state(0);
	let upperMin = $state(0);
	$effect(() => {
		if (upperHeight > upperMin) upperMin = upperHeight;
	});

	// Timing (client clock relative to server snapshot)
	let receivedAt = $state(performance.now());
	let now = $state(performance.now());
	let taskStart = performance.now();
	// quick recognition: when the picture disappeared (the answer time is measured from there)
	let flashEnd = performance.now();
	let sentTimeoutFor = '';
	let sentTick = false;
	let raf = 0;

	const runElapsed = $derived(view.elapsedMs + (view.status === 'running' ? now - receivedAt : 0));
	const taskElapsed = $derived(cur ? cur.shownElapsedMs + (now - receivedAt) : 0);
	const taskRemaining = $derived(
		cur && cur.taskTimeLimit > 0 ? cur.taskTimeLimit * 1000 - taskElapsed : null
	);
	// Only the race against the clock limits the whole run.
	const runRemaining = $derived(
		mode === 'time' && view.status === 'running' ? settings.targetTime * 1000 - runElapsed : null
	);

	// svelte-ignore state_referenced_locally
	const progress = new Tween(initial.view.fraction, { duration: 900, easing: cubicOut });
	$effect(() => {
		const f = view.fraction;
		untrack(() => progress.set(f, { duration: calm ? 0 : 900 }));
	});

	// Race against the clock: this car reaches the finish exactly at the target time.
	const clockFraction = $derived(
		mode === 'time' ? Math.min(1, runElapsed / (settings.targetTime * 1000)) : 0
	);
	const timeLead = $derived(
		mode === 'time' && view.status === 'running'
			? view.fraction >= clockFraction
				? 'me'
				: 'clock'
			: null
	);

	function ghostAt(t: number): number {
		const tl = payload.ghost;
		if (!tl || tl.length === 0) return 0;
		if (t >= tl[tl.length - 1][0]) return tl[tl.length - 1][1];
		for (let i = 1; i < tl.length; i++) {
			if (tl[i][0] >= t) {
				// step function: ghost advances when a task was solved
				return tl[i - 1][1];
			}
		}
		return 0;
	}

	const cars = $derived.by(() => {
		const list: TrackCar[] = [];
		if (mode === 'record' && payload.ghost) {
			list.push({
				id: 'ghost',
				fraction: ghostAt(runElapsed),
				model: car.model,
				color: car.color,
				lane: -1,
				ghost: true
			});
		}
		if (mode === 'time') {
			list.push({
				id: 'clock',
				fraction: clockFraction,
				model: 'monster',
				color: 'monster',
				scale: 1.2,
				lane: 1
			});
		}
		list.push({
			id: 'me',
			fraction: progress.current,
			model: car.model,
			color: car.color,
			lane: 0,
			broken: view.status === 'failed'
		});
		return list;
	});

	// ---- labyrinth ----
	const mazeLayout = $derived(
		payload.maze ? buildMaze(payload.maze.seed, payload.maze.world, view.uniqueTasks) : null
	);
	/** Obstacles in front of the exit for tasks that come again after a mistake. */
	const repeats = $derived(Math.max(0, view.total - view.uniqueTasks - view.bonus));
	const mazeWay = $derived(
		mazeLayout && payload.maze ? walk(mazeLayout, payload.maze.choices, repeats) : null
	);
	/** The avatar stands at a fork: the child chooses the way before the next task. */
	const atFork = $derived(
		view.status === 'running' &&
			mazeWay !== null &&
			mazeWay.openFork !== null &&
			view.done >= mazeWay.stops.length
	);
	/** The avatar walks to the next obstacle; the task appears when it has arrived. */
	let walking = $state(false);
	let walkTimer: ReturnType<typeof setTimeout> | undefined;
	let lastSpot = '';
	$effect(() => {
		if (scenario !== 'maze') return;
		const spot = `${view.done}|${payload.maze?.choices.length ?? 0}`;
		untrack(() => {
			if (lastSpot && spot !== lastSpot && !calm && view.status === 'running') {
				walking = true;
				clearTimeout(walkTimer);
				walkTimer = setTimeout(() => (walking = false), 2000);
			}
			lastSpot = spot;
		});
	});
	const hideTask = $derived(scenario === 'maze' && (walking || atFork));
	$effect(() => {
		// the time for the answer starts when the task is visible
		if (scenario === 'maze' && !hideTask) untrack(() => (taskStart = performance.now()));
	});
	$effect(() => {
		if (atFork && settings.readAloud === 'auto') untrack(() => speak('Welchen Weg nimmst du?'));
	});
	function arrived() {
		walking = false;
		clearTimeout(walkTimer);
	}
	async function choose(branch: Branch) {
		if (busy || !mazeWay || mazeWay.openFork === null) return;
		unlockMedia();
		await send({ type: 'choose', fork: mazeWay.openFork, branch });
	}

	$effect(() => {
		const f = cur?.flash;
		if (f?.phase === 'flash') untrack(() => (flashEnd = receivedAt + f.remainingMs));
	});

	// New task → reset input, measure time, read aloud
	let lastKey = '';
	$effect(() => {
		const key = cur?.key ?? '';
		if (key && key !== lastKey) {
			lastKey = key;
			untrack(() => {
				input = '';
				lastWrong = null;
				taskStart = performance.now() - (cur?.shownElapsedMs ?? 0);
				if (settings.readAloud === 'auto' && cur && taskHasText) speak(cur.presentation.speech);
			});
		}
	});

	function loop() {
		now = performance.now();
		if (view.status === 'running') {
			if (
				cur &&
				!hideTask &&
				taskRemaining !== null &&
				taskRemaining <= 0 &&
				sentTimeoutFor !== cur.key &&
				!busy
			) {
				sentTimeoutFor = cur.key;
				void send({ type: 'timeout', key: cur.key });
			}
			if (runRemaining !== null && runRemaining <= 0 && !sentTick && !busy) {
				sentTick = true;
				void send({ type: 'tick' });
			}
		}
		raf = requestAnimationFrame(loop);
	}

	// Layout flags (the CSS uses the same media queries).
	let wide = $state(false);
	let short = $state(false);
	let small = $state(false);
	let tiny = $state(false);
	const trackHeight = $derived(short ? 60 : wide ? 70 : tiny ? 22 : small ? 26 : 34);
	let stopMedia = () => {};

	onMount(() => {
		raf = requestAnimationFrame(loop);
		window.addEventListener('keydown', onKey);
		const mqWide = matchMedia('(orientation: landscape) and (min-width: 700px)');
		const mqShort = matchMedia('(orientation: landscape) and (max-height: 500px)');
		const mqSmall = matchMedia('(orientation: portrait) and (max-height: 700px)');
		const mqTiny = matchMedia('(orientation: portrait) and (max-height: 600px)');
		const update = () => {
			wide = mqWide.matches;
			short = mqShort.matches;
			small = mqSmall.matches;
			tiny = mqTiny.matches;
			requestAnimationFrame(() => requestAnimationFrame(() => (upperMin = 0)));
		};
		update();
		const all = [mqWide, mqShort, mqSmall, mqTiny];
		// older Safari only knows addListener
		for (const mq of all) {
			if (mq.addEventListener) mq.addEventListener('change', update);
			else mq.addListener(update);
		}
		stopMedia = () => {
			for (const mq of all) {
				if (mq.removeEventListener) mq.removeEventListener('change', update);
				else mq.removeListener(update);
			}
		};
	});
	onDestroy(() => {
		if (typeof window !== 'undefined') {
			cancelAnimationFrame(raf);
			window.removeEventListener('keydown', onKey);
			stopMedia();
			stopSpeaking();
			clearTimeout(walkTimer);
		}
	});

	const PRAISE = ['Super!', 'Richtig!', 'Klasse!', 'Toll gemacht!', 'Prima!'];

	function feedbackMessage(fb: Feedback, given?: string) {
		if (fb.failed) {
			if (settings.sound) sounds.wrong();
			message = null;
		} else if (fb.outcome === 'correct' && fb.step) {
			// a step of a decomposed task: the next question is read aloud by the new task effect
			if (settings.sound) sounds.tap();
			message = { kind: 'good', text: 'Richtig! Weiter.' };
		} else if (fb.outcome === 'correct') {
			if (settings.sound) sounds.correct();
			const text = fb.afterSolution
				? 'Gut gemacht!'
				: PRAISE[Math.floor(Math.random() * PRAISE.length)];
			message = { kind: 'good', text };
			if (settings.readAloud === 'auto') speak(text);
		} else if (fb.outcome === 'shown') {
			message = null;
		} else if (fb.outcome === 'wrong') {
			if (settings.sound) sounds.wrong();
			lastWrong = given ?? null;
			let text = 'Noch nicht – probier es nochmal.';
			const c = payload.view.current;
			let spoken = text;
			if (c?.flash) {
				text = 'Schau noch einmal genau hin.';
				spoken = text;
			} else if (c?.solution) {
				text = `Die Lösung ist ${c.solution}. Gib sie ein.`;
				spoken = 'Schau dir die Lösung an und gib sie ein.';
			} else if (c?.hint) {
				text = T.hint;
				spoken = c.hint.text ? `${text} ${c.hint.text}` : text;
			}
			message = { kind: 'warn', text };
			if (settings.readAloud === 'auto') speak(spoken);
		} else if (fb.outcome === 'timeout') {
			const c = payload.view.current;
			const text = c?.solution
				? `Die Zeit ist um. Die Lösung ist ${c.solution}. Gib sie ein.`
				: 'Die Zeit ist um – diese Aufgabe kommt später nochmal.';
			message = { kind: 'info', text };
			if (settings.readAloud === 'auto')
				speak(c?.solution ? 'Die Zeit ist um. Schau dir die Lösung an und gib sie ein.' : text);
		}
	}

	let msgTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		// only the praise fades away by itself; a pending timer of an earlier praise must not
		// remove a newer message (e.g. the hint after "?" in a quick recognition task)
		clearTimeout(msgTimer);
		if (message?.kind === 'good') msgTimer = setTimeout(() => (message = null), 1400);
	});

	/** Sends an action; returns false if it did not arrive. */
	async function send(body: Record<string, unknown>, given?: string): Promise<boolean> {
		busy = true;
		problem = null;
		const r = await sendAction(
			payload.runId,
			body.type === 'tick' ? body : { ...body, actionId: newActionId() }
		);
		busy = false;
		if (!r.ok) {
			if (r.kind === 'auth') {
				location.href = '/login';
			} else if (r.kind === 'offline') {
				problem = { kind: 'offline', text: 'Keine Verbindung zum Internet. Bitte nochmal tippen.' };
			} else if (r.kind === 'expired') {
				problem = { kind: 'expired', text: 'Diese Übung ist abgelaufen.' };
			} else {
				problem = { kind: 'server', text: r.message ?? 'Hoppla, da ist etwas schiefgelaufen.' };
			}
			return false;
		}
		const data = r.data;
		const wasRunning = payload.view.status === 'running';
		payload = data;
		receivedAt = performance.now();
		now = receivedAt;
		sentTick = false;
		feedbackMessage(data.feedback, given);
		if (wasRunning && data.view.status !== 'running' && data.view.status !== 'aborted') {
			// engine failure already played its sound with the feedback
			const celebrate = data.view.status === 'finished' || !lostToClock;
			if (settings.sound && data.view.status !== 'failed' && celebrate) sounds.finish();
			if (settings.readAloud === 'auto') speak(endText());
		}
		return true;
	}

	async function showPicture() {
		if (!cur || busy) return;
		unlockMedia();
		await send({ type: 'show', key: cur.key });
	}

	async function dontKnow() {
		if (!cur?.flash || busy || flashPhase !== 'answer') return;
		unlockMedia();
		input = '';
		await send({ type: 'unknown', key: cur.key });
	}

	async function goOn() {
		if (!cur?.flash || busy) return;
		message = null;
		await send({ type: 'proceed', key: cur.key });
	}

	async function submit(value = input) {
		if (!cur || busy || value === '' || veiled || hideTask) return;
		unlockMedia();
		const ms = Math.round(performance.now() - (cur.flash ? flashEnd : taskStart));
		const wasKeypad = value === input;
		input = '';
		const ok = await send({ type: 'answer', key: cur.key, value, ms }, value);
		// Keep the typed number if it did not arrive, so the child only has to tap again.
		if (!ok && wasKeypad && input === '') input = value;
	}

	function press(d: string) {
		if (busy || !cur || veiled || hideTask) return;
		unlockMedia();
		if (settings.sound) sounds.tap();
		if (input.length < 6) input = (input === '0' ? '' : input) + d;
	}

	function backspace() {
		input = input.slice(0, -1);
	}

	// The browser's back arrow (or back gesture) must not throw the child out of a running race:
	// it only asks "Möchtest du aufhören?". Reloading or closing the tab is still possible.
	beforeNavigate((nav) => {
		if (nav.type === 'leave' || view.status !== 'running') return;
		nav.cancel();
		confirmExit = true;
	});

	function onKey(e: KeyboardEvent) {
		if (!cur || cur.answerFormat !== 'keypad' || confirmExit) return;
		if (/^\d$/.test(e.key)) press(e.key);
		else if (e.key === '?') void dontKnow();
		else if (e.key === 'Backspace') backspace();
		else if (e.key === 'Enter') submit();
	}

	async function quit() {
		await send({ type: 'abort' });
		location.href = '/ueben';
	}

	function toggleFailed() {
		showFailed = !showFailed;
		if (showFailed && settings.readAloud === 'auto') speak('Schau dir die richtige Lösung gut an.');
	}

	function restartRun() {
		unlockMedia();
		onrestart();
	}

	$effect(() => {
		if (confirmExit && settings.readAloud === 'auto') untrack(() => speak('Möchtest du aufhören?'));
	});

	function endText() {
		const r = payload.view.result;
		if (!r) return '';
		if (payload.view.status === 'failed') return `${T.failedTitle} ${T.failedText}`;
		if (lostToClock) return T.timeLost;
		if (payload.view.status === 'timeUp')
			return `Die Zeit ist um! Du hast ${r.done} Aufgaben geschafft.`;
		if (mode === 'record' && best) {
			return newRecord
				? `Neue Bestzeit! ${clockPrecise(r.durationMs)}. Vorher waren es ${clockPrecise(best.durationMs)}.`
				: `Geschafft! Deine Zeit war ${clockPrecise(r.durationMs)}. Deine Bestzeit ist ${clockPrecise(best.durationMs)}. Beim nächsten Mal klappt es bestimmt.`;
		}
		const prize = awardKind ? ` ${T.won(awardKind)}` : '';
		return `${T.finished}${prize} ${r.firstTry} von ${r.tasks} Aufgaben waren sofort richtig.`;
	}

	const keypad = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
</script>

<div class="game" class:calm>
	<header class="bar">
		<span class="set">{setName}</span>
		{#if mode !== 'normal'}
			<span class="mode-chip">{MODE_LABEL[mode]}</span>
		{/if}
		<span class="sr-progress" aria-live="polite">
			{#if view.status === 'running'}Aufgabe {Math.min(view.done + 1, view.total)} von {view.total}{/if}
		</span>
		{#if runRemaining !== null && settings.showTimer}
			<span class="clock" aria-label="Restzeit"
				><Icon name="clock" /> {Math.max(0, Math.ceil(runRemaining / 1000))} s</span
			>
		{/if}
		{#if view.status === 'running' && !confirmExit}
			<IconButton icon="stop" label="Aufhören" onclick={() => (confirmExit = true)} />
		{/if}
	</header>

	<div class="layout">
		<div class="track-wrap">
			{#if scenario === 'rocket'}
				<RocketStage
					fraction={progress.current}
					ghost={mode === 'record' && payload.ghost ? ghostAt(runElapsed) : null}
					cloud={mode === 'time' ? clockFraction : null}
					status={view.status}
					alien={award?.meta.species
						? { species: award.meta.species, pose: award.meta.pose ?? 'wave' }
						: null}
					{calm}
					heightVh={trackHeight}
				/>
			{:else if scenario === 'maze' && mazeLayout && payload.maze}
				<MazeStage
					layout={mazeLayout}
					choices={payload.maze.choices}
					done={view.done}
					{repeats}
					status={view.status}
					{calm}
					heightVh={trackHeight}
					onarrive={arrived}
				/>
			{:else}
				<RaceTrack {cars} {calm} heightVh={trackHeight} />
				{#if trophyKind}
					<div class="trophy-pop" aria-hidden="true">
						<div class="trophy-glow"><Trophy kind={trophyKind} /></div>
					</div>
				{/if}
			{/if}
			{#if timeLead}
				<p class="lead" class:me={timeLead === 'me'}>
					{timeLead === 'me' ? T.leadMe : T.leadOpponent}
				</p>
			{/if}
			<div class="legend">
				{#if scenario === 'race'}
					<span class="me"><RaceCar model={car.model} color={car.color} size={34} /> {name}</span>
					{#if mode === 'record' && payload.ghost && best}
						<span
							><RaceCar model={car.model} color={car.color} size={34} ghost /> deine Bestzeit ({clockPrecise(
								best.durationMs
							)})</span
						>
					{/if}
					{#if mode === 'time'}
						<span
							><RaceCar model="monster" color="monster" size={34} />
							{T.opponent} (Ziel: {clock(settings.targetTime * 1000)})</span
						>
					{/if}
				{:else if scenario === 'rocket'}
					<span class="me"><ScenarioIcon scenario="rocket" size={30} /> {name}</span>
					{#if mode === 'record' && payload.ghost && best}
						<span>Geisterrakete: deine Bestzeit ({clockPrecise(best.durationMs)})</span>
					{/if}
					{#if mode === 'time'}
						<span>{T.opponent} (in {clock(settings.targetTime * 1000)} da)</span>
					{/if}
				{:else if mazeLayout}
					<span class="me">{name} · {MAZE_WORLDS[mazeLayout.world].label}</span>
				{/if}
			</div>
		</div>

		<section class="panel">
			{#if confirmExit}
				<div class="center stack">
					<p class="big-text">Möchtest du aufhören?</p>
					{#if mode === 'time'}<p>{T.opponentGoesOn}</p>{/if}
					<div class="row center-row">
						<IconButton
							icon="play"
							label={T.goOn}
							primary
							large
							onclick={() => (confirmExit = false)}
						/>
						<IconButton icon="restart" label="Neu starten" large onclick={restartRun} />
						<IconButton icon="home" label="Aufhören" large onclick={quit} />
					</div>
				</div>
			{:else if view.status !== 'running'}
				<div class="center stack finish" aria-live="polite">
					{#if view.status === 'aborted'}
						<p class="big-text">Pause gemacht.</p>
					{:else if view.status === 'failed'}
						<p class="big-text">{T.failedTitle}</p>
						<p>{T.failedText}</p>
						{#if view.failedTask?.flash}
							{#if view.failedTask.given}
								<p class="failed-given">
									Du hast <span class="num struck">{view.failedTask.given}</span> getippt.
								</p>
							{/if}
							<p>Schau dir die Menge noch einmal genau an.</p>
							{#if view.failedTask.visual}
								<HintVisual visual={view.failedTask.visual} display={settings} />
							{/if}
						{:else if view.failedTask}
							{#if view.failedTask.presentation}
								{@render expression(view.failedTask.presentation, view.failedTask.steps)}
							{/if}
							<IconButton
								icon="brain"
								label="Merk dir das!"
								large
								expanded={showFailed}
								onclick={toggleFailed}
							/>
							{#if showFailed}
								<div class="hint solution failed-task" aria-live="polite">
									{#if view.failedTask.visual}
										<HintVisual visual={view.failedTask.visual} display={settings} />
									{:else if view.failedTask.solved}
										<p>
											Das ist die richtige Lösung:
											<strong class="sol">{view.failedTask.solved}</strong>
										</p>
									{/if}
								</div>
							{/if}
						{/if}
					{:else if lostToClock}
						<p class="lost-text">{T.timeLost}</p>
					{:else if mode === 'record' && view.status === 'finished' && view.result}
						{#if scenario === 'rocket' && awardKind && award?.meta.species}
							<div class="won" class:delayed={!calm}>
								<AlienPhoto
									species={award.meta.species}
									pose={award.meta.pose ?? 'wave'}
									kind={awardKind}
									size={180}
									label
								/>
							</div>
						{/if}
						{#if newRecord && best}
							{#if !calm}<Confetti />{/if}
							<Stopwatch ms={view.result.durationMs} />
							<p class="big-text">Neue Bestzeit!</p>
							<p>
								Du warst schneller als deine alte Bestzeit von
								<strong>{clockPrecise(best.durationMs)}</strong>.
							</p>
						{:else}
							<div class="flag"><Icon name="flag" size={72} /></div>
							<p class="big-text">Geschafft!</p>
							<p>
								Deine Zeit: <strong>{clockPrecise(view.result.durationMs)}</strong>
								{#if best}(Bestzeit: {clockPrecise(best.durationMs)}){/if}
							</p>
							<p>Die Bestzeit hast du diesmal nicht geschlagen. Beim nächsten Mal klappt es!</p>
						{/if}
					{:else}
						{#if trophyKind}
							<div class="won">
								<Trophy kind={trophyKind} size={64} />
							</div>
						{:else if scenario === 'rocket' && awardKind && award?.meta.species}
							<div class="won" class:delayed={!calm}>
								<AlienPhoto
									species={award.meta.species}
									pose={award.meta.pose ?? 'wave'}
									kind={awardKind}
									size={220}
									animate={!calm}
									label
								/>
							</div>
						{:else if scenario === 'maze' && awardKind && award?.meta.seed !== undefined}
							<div class="won">
								<MazeCertificate
									seed={award.meta.seed}
									world={award.meta.world ?? 0}
									n={award.meta.n ?? view.uniqueTasks}
									choices={award.meta.choices ?? []}
									kind={awardKind}
									size={220}
									label
								/>
							</div>
						{:else}
							<div class="flag"><Icon name="flag" size={72} /></div>
						{/if}
						<p class="big-text">
							{#if view.status === 'timeUp'}
								Die Zeit ist um!
							{:else}
								Geschafft!
							{/if}
						</p>
						{#if trophyKind}
							<p class="won-text">
								Du hast einen <strong>{TROPHY_WON[trophyKind]}</strong> gewonnen!
							</p>
						{:else if awardKind}
							<p class="won-text">{T.won(awardKind)}</p>
							{#if scenario === 'rocket' && award?.meta.species}
								<p>
									{#if award.meta.isNew}
										Neu entdeckt: <strong>{alienById(award.meta.species).name}</strong>!
									{:else}
										Du hast <strong>{alienById(award.meta.species).name}</strong> wiedergesehen.
									{/if}
								</p>
							{/if}
						{/if}
						{#if mode === 'time' && view.result}
							<p>
								Deine Zeit: <strong>{clock(view.result.durationMs)}</strong>
								(Ziel: {clock(settings.targetTime * 1000)})
							</p>
						{/if}
						{#if view.result}
							<div class="stars" aria-label="{view.result.stars} von 3 Sternen">
								{#each [1, 2, 3] as n (n)}
									<span class:on={n <= view.result.stars}>★</span>
								{/each}
							</div>
							<p>
								Du hast <strong>{view.result.done}</strong> Aufgaben gerechnet. {view.result
									.firstTry} davon waren sofort richtig.
							</p>
							{#if mode === 'flawless' && view.status === 'finished' && !best && SCENARIOS[scenario].modes.includes('record')}
								<p>
									Deine Zeit: <strong>{clockPrecise(view.result.durationMs)}</strong>. Das ist jetzt
									deine Bestzeit – du kannst sie in „Bestzeit jagen“ schlagen!
								</p>
							{/if}
						{/if}
					{/if}
					{#if view.status !== 'aborted' && settings.readAloud !== 'off'}
						<button class="btn small" disabled={$speechBroken} onclick={() => speak(endText())}
							><Icon name="speaker" /> Vorlesen</button
						>
					{/if}
					<div class="row center-row">
						{#if view.status === 'failed' || lostToClock}
							<IconButton
								icon="restart"
								label="Neu starten"
								primary
								large
								disabled={busy}
								onclick={restartRun}
							/>
						{:else}
							<IconButton
								icon="replay"
								label={T.again}
								primary
								large
								disabled={busy}
								onclick={restartRun}
							/>
						{/if}
						<IconButton icon="home" label="Zur Übersicht" href="/ueben" large />
						<IconButton icon="trophy" label="Zur Vitrine" href="/ueben/vitrine" large />
					</div>
				</div>
			{:else if atFork}
				<div class="center stack" aria-live="polite">
					<!-- the answer that brought the avatar here is praised here too (or an error shown) -->
					<div class="feedback" aria-live="assertive">
						{#if problem}
							<p class="msg warn">{problem.text}</p>
							{#if problem.kind !== 'offline'}
								<IconButton icon="restart" label="Neu starten" large onclick={restartRun} />
							{/if}
						{:else if message}
							<p class="msg {message.kind}">{message.text}</p>
						{/if}
					</div>
					<p class="big-text">Welchen Weg nimmst du?</p>
					<p>Schau auf die Hindernisse: Auf einem Weg ist eines weniger.</p>
					<div class="row center-row">
						<IconButton
							icon="up"
							label="Oberer Weg"
							primary
							large
							disabled={busy}
							onclick={() => choose(0)}
						/>
						<IconButton
							icon="down"
							label="Unterer Weg"
							primary
							large
							disabled={busy}
							onclick={() => choose(1)}
						/>
					</div>
				</div>
			{:else if cur}
				<div class="upper" style:min-height="{upperMin}px">
					<div class="upper-inner" bind:clientHeight={upperHeight}>
						{#if cur.flash && flashPhase !== 'answer'}
							<div class="task stage" class:veiled={hideTask}>
								{#if flashPhase === 'ready'}
									<p class="question">Schau genau hin!</p>
									<IconButton
										icon="eye"
										label="Zeigen"
										primary
										large
										disabled={busy}
										onclick={showPicture}
									/>
								{:else}
									{#if cur.flash.visual}
										<HintVisual visual={cur.flash.visual} display={settings} />
									{/if}
									{#if flashPhase === 'revealed'}
										<IconButton
											icon="play"
											label="Weiter"
											primary
											large
											disabled={busy}
											onclick={goOn}
										/>
									{/if}
								{/if}
							</div>
						{:else}
							<div class="task" class:veiled={hideTask}>
								{#if cur.presentation.question}
									<p class="question">{cur.presentation.question}</p>
								{/if}
								{@render expression(cur.presentation, cur.steps)}
								{#if settings.readAloud !== 'off' && taskHasText}
									<button
										class="btn small speak"
										disabled={$speechBroken}
										onclick={() => speak(cur.presentation.speech)}
										aria-label="Aufgabe vorlesen"><Icon name="speaker" /> Vorlesen</button
									>
									{#if $speechSilent}
										<p class="muted small">
											Vorlesen klappt auf diesem Gerät gerade nicht. Ist der Ton an?
										</p>
									{/if}
								{/if}
							</div>
						{/if}

						{#if taskRemaining !== null && settings.showTimer}
							{@const ratio = Math.max(0, taskRemaining / (cur.taskTimeLimit * 1000))}
							<div
								class="fuel"
								role="progressbar"
								aria-label="Zeit für diese Aufgabe"
								aria-valuenow={Math.round(ratio * 100)}
								aria-valuemin="0"
								aria-valuemax="100"
							>
								<Icon name="fuel" />
								<div class="fuel-bar"><div style="width: {ratio * 100}%"></div></div>
							</div>
						{/if}

						<div class="feedback" aria-live="assertive">
							{#if problem}
								<p class="msg warn">{problem.text}</p>
								{#if problem.kind !== 'offline'}
									<IconButton icon="restart" label="Neu starten" large onclick={restartRun} />
								{/if}
							{:else if message}
								<p class="msg {message.kind}">{message.text}</p>
							{/if}
							{#if lastWrong && !cur.solution && cur.answerFormat === 'keypad'}
								<p class="muted small">Deine Antwort war: {lastWrong}</p>
							{/if}
						</div>

						{#if cur.hint && !cur.solution}
							<div class="hint">
								<!-- the picture speaks for itself; there is only text where there is something to say -->
								{#if cur.hint.text}
									<p><strong>Tipp:</strong> {cur.hint.text}</p>
								{/if}
								{#if cur.hint.visual}<HintVisual visual={cur.hint.visual} display={settings} />{/if}
								{#if settings.readAloud !== 'off' && cur.hint.text}
									<button
										class="btn small"
										disabled={$speechBroken}
										onclick={() => speak(cur.hint?.text ?? '')}
										><Icon name="speaker" /> Tipp vorlesen</button
									>
								{/if}
							</div>
						{/if}
						{#if cur.solution}
							<div class="hint solution">
								<p>
									Die Lösung ist <strong class="sol">{cur.solution}</strong>. {cur.answerFormat ===
									'keypad'
										? 'Tippe sie ein.'
										: 'Tippe sie an.'}
								</p>
								{#if cur.hint?.visual}<HintVisual
										visual={cur.hint.visual}
										display={settings}
									/>{/if}
							</div>
						{/if}
					</div>
				</div>
				{#if cur.answerFormat === 'choice' && cur.presentation.choices}
					<div class="choices" class:veiled inert={veiled} aria-hidden={veiled || undefined}>
						{#each cur.presentation.choices as c (c)}
							{@const disabled =
								cur.disabledChoices.includes(c) || (!!cur.solution && String(c) !== cur.solution)}
							<button
								class="choice"
								class:highlight={cur.solution === String(c)}
								disabled={busy || disabled || hideTask}
								onclick={() => submit(String(c))}>{c}</button
							>
						{/each}
						{#if cur.flash}
							<button
								class="choice unk"
								disabled={busy || veiled}
								onclick={dontKnow}
								aria-label="Weiß ich nicht">?</button
							>
						{/if}
					</div>
				{:else}
					<div
						class="keypad"
						class:veiled
						inert={veiled}
						aria-hidden={veiled || undefined}
						role="group"
						aria-label="Zahlenfeld"
					>
						{#each keypad as d (d)}
							<button class="key" onclick={() => press(d)} disabled={busy || hideTask}>{d}</button>
						{/each}
						<button
							class="key del"
							onclick={backspace}
							disabled={busy || input === ''}
							aria-label="Löschen">⌫</button
						>
						<button class="key" onclick={() => press('0')} disabled={busy || hideTask}>0</button>
						<button
							class="key ok"
							onclick={() => submit()}
							disabled={busy || input === '' || hideTask}
							aria-label="Fertig">✓</button
						>
						{#if cur.flash}
							<button
								class="key unk"
								onclick={dontKnow}
								disabled={busy || veiled}
								aria-label="Weiß ich nicht"><span aria-hidden="true">?</span> weiß ich nicht</button
							>
						{/if}
					</div>
				{/if}
			{/if}
		</section>
	</div>
</div>

{#snippet expression(presentation: Presentation, steps: number)}
	{@const lines = linesOf(presentation.parts)}
	{@const hasSplit = presentation.parts.some((p) => p.kind === 'num' && p.split)}
	<p
		class="expr colors-{settings.numberColors}"
		class:boxed={steps > 1}
		class:with-split={hasSplit}
		class:long={lines.length > 1}
		aria-live="polite"
	>
		{#each lines as line, li (li)}
			<span class="line" class:hang={lines.length > 1 && li === 0}>
				{#each line as part, i (i)}
					{#if part.kind === 'num' && part.split}
						<span class="num role-{part.role}"
							>{part.value}<span class="split"
								><svg
									class="branch"
									viewBox="0 0 100 20"
									preserveAspectRatio="none"
									aria-hidden="true"
									><path
										d="M50 0 L25 20 M50 0 L75 20"
										stroke="currentColor"
										stroke-width="3"
										vector-effect="non-scaling-stroke"
										fill="none"
									/></svg
								><span class="split-parts"
									>{@render cell(part.split[0])}{@render cell(part.split[1])}</span
								></span
							></span
						>
					{:else}
						{@render cell(part)}
					{/if}
					<!-- space keeps the text readable for screen readers and tests; flex ignores it -->
					<!-- eslint-disable-next-line svelte/no-useless-mustaches -->
					{' '}
				{/each}
			</span>
		{/each}
	</p>
{/snippet}

{#snippet cell(part: PresentationPart)}
	{#if part.kind === 'gap'}
		<span class="gap role-{part.role}" class:filled={input !== ''} aria-label="Antwort"
			>{input || '?'}</span
		>
	{:else if part.kind === 'blank'}
		<span class="blank role-{part.role}" aria-hidden="true"></span>
	{:else if part.kind === 'num'}
		<span class="num role-{part.role}" class:struck={part.struck}
			>{#if settings.numberColors === 'placeValue'}{#each digitPlaces(part.value) as d, di (di)}<span
						style:color={d.place ? PLACE_COLOR_HEX[placeKey[d.place]].text : undefined}
						>{d.digit}</span
					>{/each}{:else}{part.value}{/if}</span
		>
	{:else if part.kind !== 'break'}
		<span>{part.value}</span>
	{/if}
{/snippet}

<style>
	.game {
		max-width: 75rem;
		margin: 0 auto;
		padding: var(--space-2) var(--space-3) var(--space-6);
		user-select: none;
		-webkit-user-select: none;
	}
	.bar {
		display: flex;
		gap: var(--space-3);
		align-items: center;
		justify-content: space-between;
		padding: var(--space-2) 0;
	}
	.set {
		font-weight: 700;
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.mode-chip {
		background: #fff3d6;
		color: #7a4d00;
		font-weight: 700;
		font-size: 0.9rem;
		padding: 0.1rem 0.7rem;
		border-radius: 999px;
	}
	.sr-progress {
		color: var(--color-muted);
		font-size: 1rem;
		white-space: nowrap;
	}
	.clock {
		font-variant-numeric: tabular-nums;
	}
	.layout {
		display: grid;
		gap: var(--space-4);
	}
	@media (orientation: landscape) and (min-width: 700px) {
		.layout {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
			align-items: start;
		}
	}
	.track-wrap {
		position: relative;
		background: #fff;
		border-radius: var(--radius);
		padding: var(--space-2);
	}
	.lead {
		min-height: 3em;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.lead.me {
		color: #1d6b3d;
	}
	.trophy-pop {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		pointer-events: none;
		animation: pop 0.9s cubic-bezier(0.2, 1.4, 0.4, 1) 1s both;
	}
	.trophy-glow {
		width: clamp(3.5rem, 16%, 7rem);
		padding: 0.6rem;
		border-radius: 50%;
		background: radial-gradient(circle, #fffbe6 0%, #fffbe6cc 55%, #fffbe600 100%);
		filter: drop-shadow(0 4px 8px #0004);
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.2) translateY(2rem) rotate(-12deg);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	.calm .trophy-pop {
		animation: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.trophy-pop {
			animation: none;
		}
	}
	.won {
		display: flex;
		justify-content: center;
	}
	.won.delayed {
		animation: appear 0.4s ease-out 3.2s both;
	}
	@keyframes appear {
		from {
			opacity: 0;
			transform: scale(0.8);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.won.delayed {
			animation: none;
		}
	}
	.lost-text {
		margin: 0;
		font-size: 1.5em;
		font-weight: 700;
		line-height: 1.4;
		max-width: 28rem;
	}
	.won-text {
		margin: 0;
	}
	.legend {
		display: flex;
		gap: var(--space-4);
		flex-wrap: wrap;
		justify-content: center;
		font-size: 0.95rem;
		padding: var(--space-1) var(--space-2);
	}
	.legend span {
		display: inline-flex;
		gap: var(--space-2);
		align-items: center;
	}
	.panel {
		container-type: inline-size;
		background: #fff;
		border-radius: var(--radius);
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
		--panel-gap: clamp(0.4rem, 1.5vh, 1rem);
		gap: var(--panel-gap);
		min-height: 0;
	}
	@media (min-height: 800px) {
		.panel {
			min-height: 20rem;
		}
	}
	.task {
		text-align: center;
	}
	.question {
		font-size: 1.3em;
		margin: 0 0 var(--space-2);
	}
	.expr {
		font-size: 2.6rem;
		font-size: clamp(1.8rem, min(7vw, 6vh), 3.6rem);
		font-weight: 700;
		margin: var(--space-2) 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1em;
		font-variant-numeric: tabular-nums;
	}
	.line {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.25em;
		flex-wrap: wrap;
	}
	.gap {
		min-width: 2.2em;
		padding: 0 0.3em;
		border-bottom: 5px solid var(--color-primary);
		color: #9aa3ad;
	}
	.gap.filled {
		color: var(--color-text);
	}
	.num.role-a {
		color: var(--color-num-a);
	}
	.num.role-b,
	.num.role-part {
		color: var(--color-num-b);
	}
	.blank {
		display: inline-block;
		min-width: 1.4em;
		height: 1.1em;
		border: 3px dashed #c3c9d0;
		border-radius: 0.2em;
	}
	.blank.role-b,
	.blank.role-part {
		border-color: #e8a3a3;
	}
	.num {
		position: relative;
	}
	.struck {
		text-decoration: line-through;
		text-decoration-thickness: 0.12em;
		text-decoration-color: #c62828;
	}
	.expr.with-split {
		padding-bottom: 2.4em;
	}
	/* decomposition as a new equation: the second line starts with "=" below the first number */
	.expr.long {
		align-items: flex-start;
		width: fit-content;
		margin-inline: auto;
		font-size: 1.6rem;
		font-size: clamp(1.2rem, 4.2vw, 2.1rem);
	}
	@supports (width: 1cqw) {
		.expr.long {
			font-size: clamp(1.2rem, 7.5cqw, 2.1rem);
		}
	}
	.expr.long .line {
		flex-wrap: nowrap;
		justify-content: flex-start;
		gap: 0.2em;
	}
	/* invisible "=" so that the first line starts at the same place as the numbers of the second */
	.line.hang::before {
		content: '=';
		visibility: hidden;
	}
	/* decomposition tasks: every input is a box */
	.expr.boxed .gap,
	.expr.boxed .blank {
		display: inline-block;
		box-sizing: border-box;
		min-width: 1.5em;
		height: calc(1.2em + 8px);
		line-height: 1.2;
		border: 4px solid var(--color-text);
		border-radius: 0.2em;
		text-align: center;
	}
	.expr.boxed .gap.role-b,
	.expr.boxed .gap.role-part {
		border-color: var(--color-num-b);
	}
	.expr.boxed .blank {
		border-style: dashed;
		border-color: #c3c9d0;
	}
	.expr.boxed .blank.role-b,
	.expr.boxed .blank.role-part {
		border-color: #e8a3a3;
	}
	.split {
		position: absolute;
		top: 100%;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: stretch;
		font-size: 0.7em;
		color: var(--color-num-b);
	}
	.branch {
		display: block;
		width: 100%;
		height: 0.8em;
	}
	.split-parts {
		display: flex;
		gap: 0.5em;
	}
	.split-parts :global(.num) {
		min-width: 1.5em;
		text-align: center;
	}
	/* black numbers and place-value colours: no blue/red roles */
	.colors-black .num,
	.colors-placeValue .num,
	.colors-black .split,
	.colors-placeValue .split {
		color: var(--color-text);
	}
	.colors-black .blank.role-b,
	.colors-black .blank.role-part,
	.colors-placeValue .blank.role-b,
	.colors-placeValue .blank.role-part {
		border-color: #c3c9d0;
	}
	.expr.boxed.colors-black .gap.role-b,
	.expr.boxed.colors-black .gap.role-part,
	.expr.boxed.colors-placeValue .gap.role-b,
	.expr.boxed.colors-placeValue .gap.role-part {
		border-color: var(--color-text);
	}
	.colors-black .gap.role-a,
	.colors-black .gap.role-b,
	.colors-black .gap.role-part,
	.colors-placeValue .gap.role-a,
	.colors-placeValue .gap.role-b,
	.colors-placeValue .gap.role-part {
		border-bottom-color: var(--color-primary);
	}
	.gap.role-a {
		border-bottom-color: var(--color-num-a);
	}
	.gap.role-b,
	.gap.role-part {
		border-bottom-color: var(--color-num-b);
	}
	.speak {
		margin: 0 auto;
	}
	.fuel {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	.fuel-bar {
		flex: 1;
		height: 0.9rem;
		background: #eee;
		border-radius: 999px;
		overflow: hidden;
	}
	.fuel-bar > div {
		height: 100%;
		background: #6aa84f;
	}
	.feedback {
		/* room for one message line (see .msg: 1.15em font, 1.5 line height, padding) so it does not push the keypad */
		min-height: calc(1.725em + 1rem);
		text-align: center;
	}
	.msg {
		margin: 0;
		font-size: 1.15em;
		font-weight: 700;
		padding: var(--space-2);
		border-radius: 0.6rem;
	}
	.msg.good {
		color: #1d6b3d;
		background: #e5f4ea;
	}
	.msg.warn {
		color: #7a4d00;
		background: #fff3d6;
	}
	.msg.info {
		color: #23446e;
		background: #e6eef9;
	}
	/* Phone held sideways: very little height */
	@media (orientation: landscape) and (max-height: 500px) {
		.layout {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			align-items: start;
		}
		.game {
			padding-top: 0;
			padding-bottom: var(--space-2);
		}
		.bar {
			padding: 0;
		}
		.bar :global(.ibtn) {
			width: 3rem;
			height: 3rem;
			min-height: 3rem;
		}
		.panel {
			padding: var(--space-2);
			--panel-gap: 0.3rem;
		}
		.key {
			min-height: 2.6rem;
			font-size: 1.3rem;
		}
		.legend {
			display: none;
		}
	}
	/* narrow screens: the progress text would squeeze the name of the set */
	@media (max-width: 460px) {
		.sr-progress {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip: rect(0, 0, 0, 0);
			white-space: nowrap;
		}
	}
	/* Phone held upright */
	@media (orientation: portrait) and (max-height: 700px) {
		.legend {
			display: none;
		}
		.game {
			padding-bottom: var(--space-2);
		}
		.layout {
			gap: var(--space-2);
		}
		.bar {
			padding: 0;
			gap: var(--space-2);
		}
		.bar :global(.ibtn) {
			width: 3.5rem;
			height: 3.5rem;
			min-height: 3.5rem;
		}
		.track-wrap {
			padding: var(--space-1);
		}
		.expr {
			margin: 0;
		}
	}
	.hint {
		background: #fff8e6;
		border: 2px dashed #e0b84c;
		border-radius: var(--radius);
		padding: var(--space-2) var(--space-3);
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		align-items: center;
		justify-content: center;
		text-align: center;
	}
	.hint p {
		margin: 0;
	}
	.solution .sol {
		font-size: 1.6em;
	}
	.upper-inner {
		display: flex;
		flex-direction: column;
		gap: var(--panel-gap);
	}
	.keypad {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: var(--space-2);
		max-width: 24rem;
		width: 100%;
		margin: 0 auto;
	}
	.key {
		min-height: 3.6rem;
		min-height: clamp(2.6rem, 7vh, 4.2rem);
		font-size: 1.6rem;
		font-size: clamp(1.4rem, 4vh, 1.9rem);
		font-weight: 700;
		border-radius: 0.9rem;
		border: 2px solid #cfd6de;
		background: #f7f9fb;
		color: var(--color-text);
		cursor: pointer;
	}
	.key:active:not(:disabled) {
		background: #e2e9f1;
	}
	.key.ok {
		background: var(--color-success);
		border-color: var(--color-success);
		color: #fff;
	}
	.key.del {
		background: #f1eee8;
	}
	.key:disabled {
		opacity: 0.45;
	}
	.veiled {
		visibility: hidden;
	}
	.stage {
		min-height: clamp(9rem, 30dvh, 18rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--space-3);
	}
	.key.unk {
		grid-column: 1 / -1;
		font-size: 1.1rem;
		font-weight: 600;
		background: #fff8e6;
	}
	.key.unk span {
		font-size: 1.5rem;
		font-weight: 800;
	}
	.choice.unk {
		background: #fff8e6;
	}
	.choices {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
		gap: var(--space-3);
	}
	.choice {
		min-height: 5rem;
		font-size: 2.2rem;
		font-weight: 700;
		border-radius: 1rem;
		border: 3px solid #cfd6de;
		background: #f7f9fb;
		cursor: pointer;
	}
	.choice:disabled {
		opacity: 0.3;
	}
	.choice.highlight {
		border-color: var(--color-success);
		background: #e5f4ea;
		opacity: 1;
	}
	.center {
		text-align: center;
		align-items: center;
		margin: auto;
	}
	.center-row {
		justify-content: center;
	}
	.big-text {
		font-size: 1.8em;
		font-weight: 800;
		margin: 0;
	}
	.flag {
		color: #222;
	}
	.stars {
		font-size: 3.5rem;
		color: #d8d8d8;
		letter-spacing: 0.1em;
	}
	.stars .on {
		color: #f2b705;
	}
	.calm .stars .on {
		color: #b8962e;
	}
</style>
