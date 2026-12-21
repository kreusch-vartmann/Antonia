<script lang="ts">
	import Icon from './Icon.svelte';
	import Trophy from './Trophy.svelte';
	import DurationInput from './DurationInput.svelte';
	import { seconds } from '#lib/format.ts';
	import {
		MODE_LABEL,
		MODE_TEACHER_HELP,
		RUN_MODES,
		clock,
		trophyFor,
		type RunMode
	} from '#lib/domain/modes.ts';
	import type { AssignScenario } from '#lib/domain/scenarios.ts';
	import { averageMs, suggestTargetSeconds } from '#lib/domain/timing.ts';

	interface Props {
		/** Modes that are checked. */
		selected?: RunMode[];
		/** Target time in seconds, if set. */
		targetTime?: number;
		/** Number of tasks in the set, for a suggestion of the target time. */
		taskCount?: number;
		/** How often all tasks are practised in one run. */
		rounds?: number;
		/** Inputs confirmed with the tick in one pass (decomposed tasks: per step). */
		inputCount?: number;
		/** Children the set goes to, with their typical time per input in ms (null = no data yet). */
		kids?: { id: string; name: string; typicalMs: number | null }[];
		/** Games of the assignment: the labyrinth has no timed modes. */
		scenarios?: AssignScenario[];
	}

	let {
		selected = [...RUN_MODES],
		targetTime,
		taskCount = 0,
		rounds = 1,
		inputCount = 0,
		kids = [],
		scenarios = ['race']
	}: Props = $props();

	const mazeOnly = $derived(scenarios.length > 0 && scenarios.every((s) => s === 'maze'));
	const withMaze = $derived(scenarios.includes('maze') && !mazeOnly);
	const shown = $derived(
		mazeOnly ? RUN_MODES.filter((m) => m === 'normal' || m === 'flawless') : RUN_MODES
	);

	// svelte-ignore state_referenced_locally
	let timeChecked = $state(selected.includes('time'));
	// svelte-ignore state_referenced_locally
	let flawlessChecked = $state(selected.includes('flawless'));
	// svelte-ignore state_referenced_locally
	let recordChecked = $state(selected.includes('record') && selected.includes('flawless'));
	// svelte-ignore state_referenced_locally
	const startTarget = targetTime || 0;
	let minutes = $state<number | null>(Math.floor(startTarget / 60));
	let secs = $state<number | null>(startTarget % 60);
	const total = $derived((minutes ?? 0) * 60 + (secs ?? 0));

	const QUICK = [60, 90, 120, 180, 300];
	const runTasks = $derived(taskCount * rounds);
	const runInputs = $derived((inputCount || taskCount) * rounds);
	const many = $derived(kids.length >= 2);
	let targetMode = $state<'each' | 'same'>('each');
	const groupMs = $derived(
		many ? averageMs(kids.map((k) => k.typicalMs)) : (kids[0]?.typicalMs ?? null)
	);
	const suggestion = $derived(suggestTargetSeconds(groupMs, runInputs, runTasks));
	const suggestFor = (k: { typicalMs: number | null }) =>
		suggestTargetSeconds(k.typicalMs, runInputs, runTasks);
	let perKid = $state<Record<string, number>>({});
	const kidTarget = (k: { id: string; typicalMs: number | null }) => perKid[k.id] ?? suggestFor(k);

	// the shared field follows the suggestion until the teacher edits it
	// svelte-ignore state_referenced_locally
	let touched = $state(!!targetTime);
	$effect(() => {
		if (!touched) set(suggestion);
	});

	function set(totalSeconds: number) {
		minutes = Math.floor(totalSeconds / 60);
		secs = totalSeconds % 60;
	}
</script>

<fieldset class="modes">
	<legend>Bearbeitungsarten</legend>
	<p class="muted small">
		Das Kind kann nur die angehakten Bearbeitungsarten nutzen. Für jede Art bekommt es einen eigenen
		Preis (Pokal, Foto oder Urkunde). „Bestzeit jagen“ braucht eine Bestzeit aus „Fehlerfrei“ im
		selben Spiel. Eine Eingabe ist alles, was das Kind mit dem Haken bestätigt; abgebrochene Läufe
		zählen nicht für die Zeit.
	</p>
	{#if withMaze}
		<p class="muted small">
			Im Labyrinth gibt es nur „Normal“ und „Fehlerfrei“. Die anderen Arten gelten dort nicht.
		</p>
	{/if}
	{#each shown as m (m)}
		<label class="mode">
			<input
				type="checkbox"
				name="mode"
				value={m}
				checked={m === 'record' ? recordChecked && flawlessChecked : selected.includes(m)}
				disabled={m === 'record' && !flawlessChecked}
				onchange={(e) => {
					const on = e.currentTarget.checked;
					if (m === 'time') {
						timeChecked = on;
						if (on && total === 0 && suggestion > 0) set(suggestion);
					} else if (m === 'flawless') flawlessChecked = on;
					else if (m === 'record') recordChecked = on;
				}}
			/>
			<span class="cup">
				{#if trophyFor(m)}<Trophy kind={trophyFor(m)!} />{:else}<Icon
						name="stopwatch"
						size={26}
					/>{/if}
			</span>
			<span>
				<strong>{MODE_LABEL[m]}</strong>
				<small class="muted">
					{MODE_TEACHER_HELP[m]}
					{#if m === 'record' && !flawlessChecked}Dafür muss „Fehlerfrei“ angehakt sein.{/if}
				</small>
			</span>
		</label>
		{#if m === 'time' && timeChecked}
			<div class="target" role="group" aria-label="Zielzeit">
				{#if many}
					<fieldset class="targetmode">
						<legend>Zielzeit bei „Gegen die Zeit“</legend>
						<label class="row"
							><input type="radio" name="targetMode" value="each" bind:group={targetMode} /> für jedes
							Kind einzeln (nach seiner typischen Zeit)</label
						>
						<label class="row"
							><input type="radio" name="targetMode" value="same" bind:group={targetMode} /> für alle
							gleich (Durchschnitt der ausgewählten Kinder)</label
						>
					</fieldset>
				{/if}
				{#if !many || targetMode === 'same'}
					<span class="label">Zielzeit</span>
					<label class="unit">
						<input
							type="number"
							min="0"
							max="120"
							bind:value={minutes}
							oninput={() => (touched = true)}
							aria-label="Minuten"
						/>
						Min
					</label>
					<label class="unit">
						<input
							type="number"
							min="0"
							max="59"
							bind:value={secs}
							oninput={() => (touched = true)}
							aria-label="Sekunden"
						/>
						Sek
					</label>
					<input type="hidden" name="s.targetTime" value={total} />
					<span class="quick">
						{#each QUICK as q (q)}
							<button
								type="button"
								class="btn small"
								onclick={() => {
									touched = true;
									set(q);
								}}>{clock(q * 1000)}</button
							>
						{/each}
					</span>
				{:else}
					<table class="kids">
						<thead>
							<tr><th>Kind</th><th>typische Zeit pro Eingabe</th><th>Zielzeit</th></tr>
						</thead>
						<tbody>
							{#each kids as k (k.id)}
								<tr>
									<td>{k.name}</td>
									<td>{k.typicalMs === null ? 'noch keine Daten' : seconds(k.typicalMs)}</td>
									<td>
										<DurationInput
											value={kidTarget(k)}
											label={k.name}
											onchange={(v) => (perKid[k.id] = v)}
										/>
										<input type="hidden" name="t.{k.id}" value={kidTarget(k)} />
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
					<p class="muted small">
						<button type="button" class="link" onclick={() => (perKid = {})}
							>Alle Vorschläge übernehmen</button
						>
					</p>
				{/if}
				{#if suggestion > 0}
					<p class="muted small">
						{#if groupMs !== null && !many}
							Vorschlag für {runInputs} Eingaben ({seconds(groupMs)} pro Eingabe bei {kids[0].name},
							× 2):
						{:else if groupMs !== null}
							Vorschlag für {runInputs} Eingaben (Durchschnitt {seconds(groupMs)} pro Eingabe, × 2):
						{:else}
							Vorschlag für {runTasks} Aufgaben (ca. 12 s pro Aufgabe, noch keine Messwerte):
						{/if}
						<button
							type="button"
							class="link"
							onclick={() => {
								touched = false;
								perKid = {};
								set(suggestion);
							}}>{clock(suggestion * 1000)} übernehmen</button
						>
					</p>
				{/if}
				{#if (!many || targetMode === 'same') && total === 0}
					<p class="warn" role="status">Bitte eine Zielzeit eintragen.</p>
				{:else if many && targetMode === 'each' && kids.some((k) => kidTarget(k) === 0)}
					<p class="warn" role="status">Bitte für jedes Kind eine Zielzeit eintragen.</p>
				{/if}
			</div>
		{/if}
	{/each}
</fieldset>

<style>
	.mode {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-1) 0;
	}
	.mode span:last-child {
		display: flex;
		flex-direction: column;
	}
	.cup {
		width: 1.6rem;
		flex: none;
		display: flex;
		justify-content: center;
	}
	.target {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		margin: 0 0 var(--space-2) 3.2rem;
		padding: var(--space-2) var(--space-3);
		background: #fff8e6;
		border-radius: 0.6rem;
	}
	.label {
		font-weight: 700;
	}
	.unit {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.unit input {
		width: 4.5rem;
	}
	.quick {
		display: inline-flex;
		gap: var(--space-1);
		flex-wrap: wrap;
	}
	.target p {
		flex-basis: 100%;
		margin: 0;
	}
	.targetmode {
		border: 0;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		flex-basis: 100%;
	}
	.targetmode legend {
		font-weight: 700;
		padding: 0;
	}
	.kids {
		flex-basis: 100%;
	}
	.kids th {
		text-align: left;
	}
	.link {
		background: none;
		border: none;
		padding: 0;
		color: var(--color-primary);
		text-decoration: underline;
		cursor: pointer;
		font: inherit;
	}
	.warn {
		padding: var(--space-2) var(--space-3);
		background: #fff3d6;
		color: #7a4d00;
		border-radius: 0.5rem;
		font-weight: 600;
	}
</style>
