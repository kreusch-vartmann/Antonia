/**
 * Run engine: the pure state machine behind a practice run.
 *
 * It is scenario-agnostic (the race only visualises `done / total`) and
 * format-agnostic (all task logic goes through the format registry).
 * The state is JSON-serialisable so the server can keep it in Redis.
 */
import { formatOf } from '../formats';
import type {
	Hint,
	HintVisual,
	Presentation,
	PresentationPart,
	SlotPart,
	TaskContent
} from '../formats/types';
import { isFlawlessMode, type RunMode } from '../modes';
import { rng, shuffle } from '../random';
import { DEFAULT_SETTINGS, TASK_LEVEL_KEYS, type Settings } from '../settings';
import { type GameScenario } from '../scenarios';

export type TaskSettings = Pick<
	Settings,
	'answerFormat' | 'choiceCount' | 'hintAfter' | 'solutionAfter' | 'taskTimeLimit' | 'onTimeout'
>;

export interface RunTaskDef {
	id: string;
	content: TaskContent;
	settings: TaskSettings;
	/** Key of this appearance in the run; the task id, or "<id>~<round>" in later rounds. */
	slot?: string;
	/** Pass through the set (0 = first). */
	round?: number;
}

/** `failed`: engine failure in a flawless race (a mistake was made). */
export type RunStatus = 'running' | 'finished' | 'timeUp' | 'aborted' | 'failed';

interface Current {
	/** Slot key of the task in this run (see RunTaskDef.slot). */
	taskId: string;
	presentation: number;
	/** Wrong attempts in this presentation (all steps). */
	wrong: number;
	/** Wrong attempts in the current step (hints and solution depend on this). */
	stepWrong?: number;
	/** Current step of a task with several answers, and the answers given so far. */
	step?: number;
	filled?: string[];
	timeouts: number;
	hintShown: boolean;
	solutionShown: boolean;
	choices?: number[];
	disabledChoices: number[];
	shownAt: number;
	/** Quick recognition: when the child tapped "Zeigen" (server time). */
	flashedAt?: number;
	/** Quick recognition: after a mistake or "?" the picture stays until the child goes on. */
	revealed?: boolean;
}

export interface RunState {
	v: 1;
	/** Missing in states stored before race modes existed (= normal). */
	mode?: RunMode;
	seed: number;
	rngCounter: number;
	startedAt: number;
	finishedAt?: number;
	status: RunStatus;
	settings: Settings;
	/** The game scenario (race, rocket, or maze). */
	scenario: GameScenario;
	/** Tasks by slot key. */
	tasks: Record<string, RunTaskDef>;
	/** Number of tasks to solve in this run (every appearance counts, repeats for mistakes do not). */
	uniqueTasks: number;
	queue: string[];
	current: Current | null;
	done: number;
	total: number;
	presentations: Record<string, number>;
	requeues: Record<string, number>;
	firstTry: number;
	seq: number;
	timeline: [number, number][];
	/** Slot of the task that ended a flawless race (so the child can look at the solution). */
	failedTaskId?: string;
	/** The step that went wrong, the answers before it and what the child gave (null: no answer). */
	failedAt?: { step: number; filled: string[]; given: string | null };
	/** Labyrinth: tasks added because the child took a longer way. */
	bonus?: number;
}

export interface AnswerEventDraft {
	taskId: string;
	taskSnapshot: TaskContent;
	family: string;
	seq: number;
	round: number;
	step: number;
	steps: number;
	/** `unknown`: the child tapped the question mark (quick recognition). */
	kind: 'answer' | 'timeout' | 'unknown';
	given: string | null;
	correct: boolean;
	attempt: number;
	presentation: number;
	hintShown: boolean;
	solutionShown: boolean;
	ms: number | null;
	errorPattern: string | null;
}

export interface Feedback {
	outcome: 'correct' | 'wrong' | 'timeout' | 'ignored' | 'shown' | 'chosen';
	/** Solved after the solution had been shown. */
	afterSolution?: boolean;
	/** Solved on the very first try. */
	firstTry?: boolean;
	/** A step of a task with several answers was right, the task goes on. */
	step?: boolean;
	/** The mistake ended a flawless race (engine failure). */
	failed?: boolean;
}

export interface StepResult {
	state: RunState;
	feedback: Feedback;
	events: AnswerEventDraft[];
}

export interface CurrentView {
	key: string;
	presentation: Presentation;
	answerFormat: 'keypad' | 'choice';
	wrong: number;
	hint: Hint | null;
	solution: string | null;
	disabledChoices: number[];
	taskTimeLimit: number;
	/** ms since the task was shown (for timers after reload). */
	shownElapsedMs: number;
	/** Current step and number of steps (more than one for decomposed tasks). */
	step: number;
	steps: number;
	/** Quick recognition: the picture and where the child is in the task. */
	flash?: FlashView;
}

export interface FlashView {
	/** Only while the picture is visible (the number is never sent before). */
	visual: Extract<HintVisual, { kind: 'quantity' }> | null;
	/**
	 * `ready`: waiting for "Zeigen", `flash`: the picture is visible, `answer`: the picture is gone,
	 * `revealed`: after a mistake the picture stays until the child goes on.
	 */
	phase: 'ready' | 'flash' | 'answer' | 'revealed';
	flashMs: number;
	/** Remaining display time in phase `flash` (for a reload in the middle of it). */
	remainingMs: number;
}

/** The task that ended a flawless race, with its solution and picture. */
export interface FailedTaskView {
	/** The task as the child saw it, with the wrong answer filled in and struck through. */
	presentation: Presentation | null;
	/** Number of answers of the task (more than one: the answers are shown in boxes). */
	steps: number;
	/** What the child gave, null after a timeout or "?". */
	given: string | null;
	/**
	 * The whole task with all answers filled in, e.g. "550 = 480 + 70". Null where a picture shows
	 * the solution (up to 100) and for quick recognition: the child works out the number.
	 */
	solved: string | null;
	solution: string | null;
	visual: Hint['visual'] | null;
	/** Quick recognition: show only the picture. */
	flash?: true;
}

export interface RunView {
	mode: RunMode;
	status: RunStatus;
	done: number;
	total: number;
	fraction: number;
	elapsedMs: number;
	uniqueTasks: number;
	current: CurrentView | null;
	/** Only in a failed "flawless" race (not in the race against the best time). */
	failedTask: FailedTaskView | null;
	/** Labyrinth: tasks added for longer ways (0 elsewhere). */
	bonus: number;
	result: RunResult | null;
}

export interface RunResult {
	stars: number;
	firstTry: number;
	tasks: number;
	done: number;
	durationMs: number;
}

const MAX_TIMEOUTS_BEFORE_SOLUTION = 2;

function random(state: RunState): () => number {
	state.rngCounter += 1;
	return rng(state.seed ^ (state.rngCounter * 0x9e3779b1));
}

export function pickTaskSettings(s: Settings): TaskSettings {
	return Object.fromEntries(TASK_LEVEL_KEYS.map((k) => [k, s[k]])) as TaskSettings;
}

/**
 * Race against the clock: the clock car is the only opponent.
 */
export function applyMode(settings: Settings, mode: RunMode): Settings {
	if (mode === 'time' && settings.targetTime <= 0) throw new Error('time race needs a target time');
	return settings;
}

/** Time limit of the whole run in seconds: the target time of the race against the clock. */
export function runTimeLimit(state: RunState): number {
	return state.mode === 'time' ? state.settings.targetTime : 0;
}

export function createRun(opts: {
	tasks: RunTaskDef[];
	settings: Settings;
	seed: number;
	now: number;
	mode?: RunMode;
	scenario?: GameScenario;
}): RunState {
	if (opts.tasks.length === 0) throw new Error('run needs at least one task');
	const mode = opts.mode ?? 'normal';
	const scenario = opts.scenario ?? 'race';
	const settings = applyMode(opts.settings, mode);
	const state: RunState = {
		v: 1,
		mode,
		seed: opts.seed,
		rngCounter: 0,
		startedAt: opts.now,
		status: 'running',
		settings,
		scenario,
		tasks: {},
		uniqueTasks: 0,
		queue: [],
		current: null,
		done: 0,
		total: 0,
		presentations: {},
		requeues: {},
		firstTry: 0,
		seq: 0,
		timeline: [[0, 0]]
	};
	let list = opts.tasks;
	if (settings.order === 'shuffle') list = shuffle(list, random(state));
	if (settings.tasksPerRun > 0) list = list.slice(0, settings.tasksPerRun);
	// Practise all tasks several times: every pass gets its own slots.
	const slots: RunTaskDef[] = [];
	const rounds = Math.max(1, settings.rounds ?? 1);
	for (let r = 0; r < rounds; r++) {
		let pass = list;
		if (r > 0 && settings.order === 'shuffle') {
			pass = shuffle(list, random(state));
			// never the same task twice in a row at the border of two passes
			if (pass.length > 1 && pass[0].id === slots[slots.length - 1].id)
				pass = [...pass.slice(1), pass[0]];
		}
		for (const t of pass) slots.push({ ...t, slot: r === 0 ? t.id : `${t.id}~${r}`, round: r });
	}
	for (const t of slots) state.tasks[t.slot!] = t;
	state.queue = slots.map((t) => t.slot!);
	state.uniqueTasks = slots.length;
	state.total = slots.length;
	advance(state, opts.now);
	return state;
}

function fraction(state: RunState) {
	return state.total === 0 ? 0 : state.done / state.total;
}

function mark(state: RunState, now: number) {
	const f = Math.round(fraction(state) * 1000) / 1000;
	const last = state.timeline[state.timeline.length - 1];
	if (!last || last[1] !== f) state.timeline.push([now - state.startedAt, f]);
}

function advance(state: RunState, now: number) {
	const id = state.queue.shift();
	if (!id) {
		finish(state, now, 'finished');
		return;
	}
	const def = state.tasks[id];
	const presentation = (state.presentations[id] ?? 0) + 1;
	state.presentations[id] = presentation;
	state.current = {
		taskId: id,
		presentation,
		wrong: 0,
		stepWrong: 0,
		step: 0,
		filled: [],
		timeouts: 0,
		hintShown: false,
		solutionShown: false,
		choices: makeChoices(state, def, 0),
		disabledChoices: [],
		shownAt: now
	};
}

/** Answer options for one step (choice mode only). */
function makeChoices(state: RunState, def: RunTaskDef, step: number): number[] | undefined {
	if (def.settings.answerFormat !== 'choice') return undefined;
	const fmt = formatOf(def.content);
	const r = random(state);
	const answer = fmt.expected(def.content, step);
	const wrong = fmt.distractors(def.content, def.settings.choiceCount - 1, r, step);
	return shuffle([answer, ...wrong], r);
}

function finish(state: RunState, now: number, status: RunStatus) {
	state.status = status;
	state.finishedAt = now;
	state.current = null;
	mark(state, now);
}

/** The picture of a quick recognition task, or null for any other task. */
function flashOf(def: RunTaskDef) {
	const fmt = formatOf(def.content);
	return fmt.flash ? fmt.flash(def.content) : null;
}

function flashMs(state: RunState): number {
	return state.settings.flashTime ?? DEFAULT_SETTINGS.flashTime;
}

/** The child may answer (or tap "?") once the picture is gone; a little tolerance for lag. */
function canAnswerFlash(state: RunState, cur: Current, now: number): boolean {
	return (
		cur.flashedAt !== undefined && !cur.revealed && now - cur.flashedAt >= flashMs(state) - 300
	);
}

function fail(state: RunState, cur: Current, now: number, given: string | null) {
	// quick recognition always shows the picture after a failure, also in the race against the best time
	if (state.mode === 'flawless' || flashOf(state.tasks[cur.taskId])) {
		state.failedTaskId = cur.taskId;
		state.failedAt = { step: cur.step ?? 0, filled: [...(cur.filled ?? [])], given };
	}
	finish(state, now, 'failed');
}

/** A wrong answer or "?" in quick recognition: no hints, the picture stays until the child goes on. */
function missFlash(
	state: RunState,
	cur: Current,
	now: number,
	event: AnswerEventDraft
): StepResult {
	if (isFlawlessMode(state.mode)) {
		fail(state, cur, now, event.given);
		return { state, feedback: { outcome: 'wrong', failed: true }, events: [event] };
	}
	cur.wrong += 1;
	cur.revealed = true;
	return { state, feedback: { outcome: 'wrong' }, events: [event] };
}

/** The presentation of the failed step with the wrong answer in the gap, struck through. */
function failedPresentation(def: RunTaskDef, at: NonNullable<RunState['failedAt']>): Presentation {
	const { question, parts, speech } = formatOf(def.content).present(def.content, {
		step: at.step,
		filled: at.filled
	});
	const struck = (p: SlotPart): SlotPart =>
		p.kind === 'gap' && at.given !== null
			? { kind: 'num', value: at.given, role: p.role, struck: true }
			: p;
	return {
		question,
		speech,
		parts: parts.map((p): PresentationPart => {
			if (p.kind === 'gap') return struck(p) as PresentationPart;
			if (p.kind === 'num' && p.split)
				return { ...p, split: [struck(p.split[0]), struck(p.split[1])] };
			return p;
		})
	};
}

function failedTask(state: RunState): FailedTaskView | null {
	const def = state.failedTaskId ? state.tasks[state.failedTaskId] : undefined;
	if (state.status !== 'failed' || !def) return null;
	const at = state.failedAt ?? { step: 0, filled: [], given: null };
	const flash = flashOf(def);
	if (flash) {
		return {
			presentation: null,
			steps: 1,
			given: at.given,
			solved: null,
			solution: null,
			visual: flash,
			flash: true
		};
	}
	const fmt = formatOf(def.content);
	const last = fmt.steps(def.content) - 1;
	const visual = fmt.hint(def.content, last)?.visual ?? null;
	return {
		presentation: failedPresentation(def, at),
		steps: last + 1,
		given: at.given,
		// with a picture (up to 100) the child works out the number from the picture
		solved: visual ? null : fmt.solved(def.content),
		solution: visual ? null : fmt.solution(def.content, last),
		visual
	};
}

export function computeStars(firstTry: number, tasks: number, done: number, status: RunStatus) {
	if (status === 'aborted' || status === 'failed' || tasks === 0) return 0;
	if (status === 'timeUp' && done === 0) return 0;
	const ratio = firstTry / tasks;
	if (ratio >= 0.9) return 3;
	if (ratio >= 0.6) return 2;
	return 1;
}

/** Ends the run if the overall time limit is reached. */
export function tick(state: RunState, now: number): boolean {
	if (state.status !== 'running') return false;
	const limit = runTimeLimit(state);
	if (limit > 0 && now - state.startedAt >= limit * 1000) {
		finish(state, now, 'timeUp');
		return true;
	}
	return false;
}

function eventBase(
	state: RunState,
	cur: Current
): Omit<AnswerEventDraft, 'kind' | 'given' | 'correct' | 'ms' | 'errorPattern'> {
	const def = state.tasks[cur.taskId];
	state.seq += 1;
	return {
		taskId: def.id,
		taskSnapshot: def.content,
		round: def.round ?? 0,
		family: formatOf(def.content).family(def.content),
		seq: state.seq,
		step: cur.step ?? 0,
		steps: formatOf(def.content).steps(def.content),
		attempt: (cur.stepWrong ?? cur.wrong) + 1,
		presentation: cur.presentation,
		hintShown: cur.hintShown,
		solutionShown: cur.solutionShown
	};
}

function registerWrong(state: RunState, cur: Current) {
	const def = state.tasks[cur.taskId];
	const stepWrong = (cur.stepWrong ?? cur.wrong) + 1;
	cur.wrong += 1;
	cur.stepWrong = stepWrong;
	if (stepWrong >= def.settings.solutionAfter) cur.solutionShown = true;
	if (def.settings.hintAfter > 0 && stepWrong >= def.settings.hintAfter) {
		// no hint without a hint to show (e.g. none over 100)
		const fmt = formatOf(def.content);
		if (fmt.hint(def.content, cur.step ?? 0) !== null) cur.hintShown = true;
	}
}

export function answer(
	state: RunState,
	input: { key: string; value: string; ms: number | null },
	now: number
): StepResult {
	if (tick(state, now)) return { state, feedback: { outcome: 'ignored' }, events: [] };
	const cur = state.current;
	if (state.status !== 'running' || !cur || input.key !== currentKey(cur)) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	const def = state.tasks[cur.taskId];
	const fmt = formatOf(def.content);
	const flash = flashOf(def);
	if (flash && !canAnswerFlash(state, cur, now)) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	const value = input.value.trim().slice(0, 12);
	if (cur.choices && cur.disabledChoices.includes(Number(value))) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	const step = cur.step ?? 0;
	const steps = fmt.steps(def.content);
	const correct = fmt.check(def.content, value, step);
	const ms = input.ms === null ? null : Math.max(0, Math.min(Math.round(input.ms), 3_600_000));
	const event: AnswerEventDraft = {
		...eventBase(state, cur),
		kind: 'answer',
		given: value,
		correct,
		ms,
		errorPattern: correct ? null : fmt.errorPattern(def.content, value, step)
	};

	if (correct && step < steps - 1) {
		// A step of a decomposed task: the task goes on, the car does not move.
		cur.filled = [...(cur.filled ?? []), value];
		cur.step = step + 1;
		cur.stepWrong = 0;
		cur.hintShown = false;
		cur.solutionShown = false;
		cur.disabledChoices = [];
		cur.choices = makeChoices(state, def, step + 1);
		cur.shownAt = now;
		return { state, feedback: { outcome: 'correct', step: true }, events: [event] };
	}

	if (correct) {
		const firstTry = cur.presentation === 1 && cur.wrong === 0 && cur.timeouts === 0;
		if (firstTry) state.firstTry += 1;
		state.done += 1;
		// quick recognition tasks are repeated by "go on", not by this rule
		const needsRepeat =
			!flash &&
			state.settings.repeatWrong &&
			(cur.wrong > 0 || cur.solutionShown || cur.timeouts > 0) &&
			(state.requeues[cur.taskId] ?? 0) < 1;
		if (needsRepeat) {
			state.total += 1;
			state.queue.push(cur.taskId);
			state.requeues[cur.taskId] = (state.requeues[cur.taskId] ?? 0) + 1;
		}
		const afterSolution = cur.solutionShown;
		mark(state, now);
		advance(state, now);
		return { state, feedback: { outcome: 'correct', afterSolution, firstTry }, events: [event] };
	}

	if (flash) return missFlash(state, cur, now, event);

	if (isFlawlessMode(state.mode)) {
		fail(state, cur, now, value);
		return { state, feedback: { outcome: 'wrong', failed: true }, events: [event] };
	}

	if (cur.choices) cur.disabledChoices.push(Number(value));
	registerWrong(state, cur);
	return { state, feedback: { outcome: 'wrong' }, events: [event] };
}

export function timeout(state: RunState, input: { key: string }, now: number): StepResult {
	if (tick(state, now)) return { state, feedback: { outcome: 'ignored' }, events: [] };
	const cur = state.current;
	if (state.status !== 'running' || !cur || input.key !== currentKey(cur)) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	const def = state.tasks[cur.taskId];
	// the child has as much time as needed to answer a quick recognition task
	if (flashOf(def) || def.settings.taskTimeLimit <= 0 || cur.solutionShown) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	// Reject early timeouts (client clock tricks); allow 1s tolerance.
	if (now - cur.shownAt < def.settings.taskTimeLimit * 1000 - 1000) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	const event: AnswerEventDraft = {
		...eventBase(state, cur),
		kind: 'timeout',
		given: null,
		correct: false,
		ms: now - cur.shownAt,
		errorPattern: null
	};
	cur.timeouts += 1;
	if (def.settings.onTimeout === 'wrong') {
		if (isFlawlessMode(state.mode)) {
			fail(state, cur, now, null);
			return { state, feedback: { outcome: 'timeout', failed: true }, events: [event] };
		}
		registerWrong(state, cur);
		cur.shownAt = now;
	} else if (cur.timeouts >= MAX_TIMEOUTS_BEFORE_SOLUTION) {
		cur.solutionShown = true;
		cur.shownAt = now;
	} else {
		// Try again later: put the task back at the end of the queue.
		state.queue.push(cur.taskId);
		state.presentations[cur.taskId] -= 1;
		const timeouts = cur.timeouts;
		advance(state, now);
		// Keep the timeout count if the same task comes right back.
		if (state.current && state.current.taskId === cur.taskId) state.current.timeouts = timeouts;
	}
	return { state, feedback: { outcome: 'timeout' }, events: [event] };
}

/** Quick recognition: the child taps "Zeigen"; from now on the picture is visible for the display time. */
export function show(state: RunState, input: { key: string }, now: number): StepResult {
	if (tick(state, now)) return { state, feedback: { outcome: 'ignored' }, events: [] };
	const cur = state.current;
	if (state.status !== 'running' || !cur || input.key !== currentKey(cur)) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	if (!flashOf(state.tasks[cur.taskId]) || cur.flashedAt !== undefined || cur.revealed) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	cur.flashedAt = now;
	return { state, feedback: { outcome: 'shown' }, events: [] };
}

/** Quick recognition: the child does not know the number ("?"); counts like a wrong answer. */
export function unknown(state: RunState, input: { key: string }, now: number): StepResult {
	if (tick(state, now)) return { state, feedback: { outcome: 'ignored' }, events: [] };
	const cur = state.current;
	if (state.status !== 'running' || !cur || input.key !== currentKey(cur)) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	if (!flashOf(state.tasks[cur.taskId]) || !canAnswerFlash(state, cur, now)) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	const event: AnswerEventDraft = {
		...eventBase(state, cur),
		kind: 'unknown',
		given: null,
		correct: false,
		ms: Math.max(0, now - cur.flashedAt! - flashMs(state)),
		errorPattern: null
	};
	return missFlash(state, cur, now, event);
}

/**
 * Quick recognition: the child has looked at the picture again and goes on. The task is repeated
 * later, at the end of the queue, until it is solved.
 */
export function proceed(state: RunState, input: { key: string }, now: number): StepResult {
	if (tick(state, now)) return { state, feedback: { outcome: 'ignored' }, events: [] };
	const cur = state.current;
	if (state.status !== 'running' || !cur || input.key !== currentKey(cur) || !cur.revealed) {
		return { state, feedback: { outcome: 'ignored' }, events: [] };
	}
	state.requeues[cur.taskId] = (state.requeues[cur.taskId] ?? 0) + 1;
	state.queue.push(cur.taskId);
	advance(state, now);
	return { state, feedback: { outcome: 'ignored' }, events: [] };
}

export function abort(state: RunState, now: number): RunState {
	if (state.status === 'running') finish(state, now, 'aborted');
	return state;
}

/**
 * Labyrinth: the child took a longer way. `count` tasks of the run are presented once more at the
 * end. They count like repetitions: never "first try", so the stars do not change.
 */
export function addBonus(state: RunState, count: number, now: number): RunState {
	if (state.status !== 'running' || count <= 0) return state;
	const keys = Object.keys(state.tasks);
	const picked = shuffle(keys, random(state)).slice(0, count);
	while (picked.length < count) picked.push(keys[picked.length % keys.length]);
	state.queue.push(...picked);
	state.total += count;
	state.bonus = (state.bonus ?? 0) + count;
	mark(state, now);
	return state;
}

/** Labyrinth: the task is only shown now (after the child chose a way), its time starts anew. */
export function restartTaskClock(state: RunState, now: number): RunState {
	if (state.status === 'running' && state.current) state.current.shownAt = now;
	return state;
}

function currentKey(cur: Current) {
	const base = `${cur.taskId}:${cur.presentation}:${cur.timeouts}`;
	return cur.step ? `${base}:${cur.step}` : base;
}

export function result(state: RunState): RunResult | null {
	if (state.status === 'running') return null;
	return {
		stars: computeStars(state.firstTry, state.uniqueTasks, state.done, state.status),
		firstTry: state.firstTry,
		tasks: state.uniqueTasks,
		done: state.done,
		durationMs: (state.finishedAt ?? state.startedAt) - state.startedAt
	};
}

function flashView(
	state: RunState,
	cur: Current,
	visual: NonNullable<FlashView['visual']>,
	now: number
): FlashView {
	const ms = flashMs(state);
	const elapsed = cur.flashedAt === undefined ? 0 : now - cur.flashedAt;
	let phase: FlashView['phase'] = 'answer';
	if (cur.flashedAt === undefined) phase = 'ready';
	else if (cur.revealed) phase = 'revealed';
	else if (elapsed < ms) phase = 'flash';
	return {
		visual: phase === 'flash' || phase === 'revealed' ? visual : null,
		phase,
		flashMs: ms,
		remainingMs: phase === 'flash' ? ms - elapsed : 0
	};
}

export function view(state: RunState, now: number): RunView {
	const cur = state.current;
	let current: CurrentView | null = null;
	if (cur && state.status === 'running') {
		const def = state.tasks[cur.taskId];
		const fmt = formatOf(def.content);
		const step = cur.step ?? 0;
		const flash = flashOf(def);
		current = {
			key: currentKey(cur),
			presentation: {
				...fmt.present(def.content, { step, filled: cur.filled ?? [] }),
				choices: cur.choices
			},
			answerFormat: def.settings.answerFormat,
			wrong: cur.wrong,
			hint: cur.hintShown || cur.solutionShown ? fmt.hint(def.content, step) : null,
			solution: cur.solutionShown ? fmt.solution(def.content, step) : null,
			disabledChoices: cur.disabledChoices,
			taskTimeLimit: cur.solutionShown || flash ? 0 : def.settings.taskTimeLimit,
			shownElapsedMs: Math.max(0, now - cur.shownAt),
			step,
			steps: fmt.steps(def.content),
			flash: flash ? flashView(state, cur, flash, now) : undefined
		};
	}
	return {
		mode: state.mode ?? 'normal',
		status: state.status,
		done: state.done,
		total: state.total,
		fraction: fraction(state),
		elapsedMs: (state.finishedAt ?? now) - state.startedAt,
		uniqueTasks: state.uniqueTasks,
		bonus: state.bonus ?? 0,
		current,
		failedTask: failedTask(state),
		result: result(state)
	};
}
