import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import type { Kv } from '../kv/types';
import {
	DEFAULT_SETTINGS,
	DISPLAY_KEYS,
	displaySettings,
	resolveSettings,
	type DisplaySettings,
	type Settings
} from '#lib/domain/settings.ts';
import { RUN_MODES, isFlawlessMode, type RunMode } from '#lib/domain/modes.ts';
import {
	abort,
	addBonus,
	answer,
	createRun,
	pickTaskSettings,
	proceed,
	restartTaskClock,
	result,
	show,
	tick,
	timeout,
	unknown,
	view,
	type AnswerEventDraft,
	type Feedback,
	type RunState,
	type RunView
} from '#lib/domain/run/engine.ts';
import {
	GAME_SCENARIOS,
	SCENARIOS,
	awardFor,
	gameOf,
	type AwardKind,
	type AwardMeta,
	type GameScenario
} from '#lib/domain/scenarios.ts';
import { buildMaze, forkBonus, walk, type Branch } from '#lib/domain/maze.ts';
import { randomSeed } from '#lib/domain/random.ts';
import { activeAssignmentsForChild, bestTimes, gameKey, type BestTime } from './sets';
import { ValidationError } from './accounts';
import { mazeFor } from './maze';
import { nextSighting } from './aliens';

const { assignment, taskSet, student, run, answerEvent, trophy } = schema;

const RUN_TTL = 24 * 60 * 60;

/** An unfinished run can be resumed this long after the last action of the child. */
export const RESUME_WINDOW_MS = 10 * 60_000;

export type RunErrorCode =
	| 'not_available' // assignment not active / not the child's
	| 'mode_locked' // mode not allowed or record without best time
	| 'no_tasks'
	| 'no_target'
	| 'not_found'; // run missing in Redis / belongs to another child

export class RunError extends ValidationError {
	constructor(
		public code: RunErrorCode,
		message: string
	) {
		super(message);
	}
}

interface StoredRun {
	runId: string;
	studentId: string;
	assignmentId: string;
	setId: string;
	engine: RunState;
	/** Game of the run; missing in runs stored before the games existed (= race). */
	scenario?: GameScenario;
	/** Labyrinth: seed and world of the child's labyrinth and the ways chosen so far. */
	maze?: { seed: number; world: number; choices: Branch[] };
	/** Last client action (ms epoch); missing in older states = engine.startedAt. */
	lastActionAt?: number;
	/** Dedupe of retried requests: id and feedback of the last applied action. */
	lastAction?: { id: string; feedback: Feedback };
}

function lastActive(s: StoredRun): number {
	return s.lastActionAt ?? s.engine.startedAt;
}

export type ClientSettings = Pick<
	Settings,
	'readAloud' | 'sound' | 'calm' | 'largeText' | 'targetTime' | 'showTimer' | 'flashTime'
> &
	DisplaySettings;

export interface RunPayload {
	runId: string;
	scenario: GameScenario;
	/** Labyrinth: the labyrinth and the ways chosen so far (null in other games). */
	maze: { seed: number; world: number; choices: Branch[] } | null;
	/** Prize of the finished run (null: none or not finished yet). */
	award: { kind: AwardKind; meta: AwardMeta } | null;
	view: RunView;
	settings: ClientSettings;
	/** Progress of the best run, for the ghost car (race against the best time only). */
	ghost: [number, number][] | null;
	/** Best earlier time with this set (flawless races only), without the run itself. */
	best: Pick<BestTime, 'durationMs' | 'at'> | null;
}

const runKey = (id: string) => `run:${id}`;
const activeKey = (assignmentId: string, scenario: GameScenario, mode: RunMode) =>
	scenario === 'race'
		? `activerun:${assignmentId}:${mode}`
		: `activerun:${assignmentId}:${scenario}:${mode}`;

// Serialise actions per run within this process (double taps etc.).
const locks = new Map<string, Promise<unknown>>();
async function withLock<T>(id: string, fn: () => Promise<T>): Promise<T> {
	const prev = locks.get(id) ?? Promise.resolve();
	const next = prev.then(fn, fn);
	locks.set(
		id,
		next.catch(() => {})
	);
	try {
		return await next;
	} finally {
		if (locks.get(id) === next || locks.size > 1000) locks.delete(id);
	}
}

function clientSettings(s: Settings): ClientSettings {
	return {
		readAloud: s.readAloud,
		sound: s.sound,
		calm: s.calm,
		largeText: s.largeText,
		targetTime: s.targetTime,
		showTimer: s.showTimer,
		flashTime: s.flashTime ?? DEFAULT_SETTINGS.flashTime,
		// runs stored before these settings existed fall back to the defaults
		...displaySettings(Object.fromEntries(DISPLAY_KEYS.map((k) => [k, s[k]])))
	};
}

async function load(kv: Kv, runId: string): Promise<StoredRun | null> {
	const raw = await kv.get(runKey(runId));
	return raw ? (JSON.parse(raw) as StoredRun) : null;
}

async function save(kv: Kv, s: StoredRun) {
	await kv.set(runKey(s.runId), JSON.stringify(s), RUN_TTL);
}

async function reference(db: Db, s: StoredRun) {
	const best = await bestTimes(db, s.studentId, [s.setId], s.runId);
	return best.get(gameKey(s.setId, gameOf(s.scenario))) ?? null;
}

async function awardOf(db: Db, runId: string): Promise<RunPayload['award']> {
	const [t] = await db
		.select({ kind: trophy.kind, meta: trophy.meta })
		.from(trophy)
		.where(eq(trophy.runId, runId));
	return t ? { kind: t.kind, meta: t.meta } : null;
}

/** Labyrinth: the fork the avatar stands at; the child has to choose the way first. */
function mazeWaiting(s: StoredRun): number | null {
	if (!s.maze || s.engine.status !== 'running') return null;
	const layout = buildMaze(s.maze.seed, s.maze.world, s.engine.uniqueTasks);
	const way = walk(layout, s.maze.choices, 0);
	return way.openFork !== null && s.engine.done >= way.stops.length ? way.openFork : null;
}

async function payload(db: Db, s: StoredRun, now: number): Promise<RunPayload> {
	const flawless = isFlawlessMode(s.engine.mode);
	const best = flawless ? await reference(db, s) : null;
	let ghost: [number, number][] | null = null;
	if (best && s.engine.mode === 'record') {
		const [row] = await db
			.select({ timeline: run.timeline })
			.from(run)
			.where(eq(run.id, best.runId));
		ghost = row?.timeline ?? null;
	}
	return {
		runId: s.runId,
		scenario: gameOf(s.scenario),
		maze: s.maze ?? null,
		award: s.engine.status === 'finished' ? await awardOf(db, s.runId) : null,
		view: view(s.engine, now),
		settings: clientSettings(s.engine.settings),
		ghost,
		best: best ? { durationMs: best.durationMs, at: best.at } : null
	};
}

/**
 * Starts a run (or resumes the running one of the same mode) for an active
 * assignment of the child.
 */
export async function startOrResumeRun(
	db: Db,
	kv: Kv,
	studentId: string,
	assignmentId: string,
	mode: RunMode = 'normal',
	now = Date.now(),
	opts: { fresh?: boolean; scenario?: GameScenario } = {}
): Promise<RunPayload> {
	const active = await activeAssignmentsForChild(db, studentId);
	const available = active.find((a) => a.id === assignmentId);
	if (!available) throw new RunError('not_available', 'Diese Aufgabe ist nicht verfügbar.');
	let scenario: GameScenario;
	if (available.scenario === 'choice') {
		if (!opts.scenario) throw new RunError('not_available', 'Bitte wähle zuerst ein Spiel aus.');
		scenario = opts.scenario;
	} else {
		if (opts.scenario && opts.scenario !== available.scenario)
			throw new RunError('not_available', 'Diese Aufgabe ist nicht verfügbar.');
		scenario = available.scenario;
	}
	const game = available.games[scenario];
	if (!game || !game.modes.includes(mode))
		throw new RunError(
			'mode_locked',
			'Diese Bearbeitungsart ist für dich gerade nicht freigegeben.'
		);
	if (mode === 'record' && !game.best)
		throw new RunError('mode_locked', SCENARIOS[scenario].texts.recordLocked);

	const existingId = await kv.get(activeKey(assignmentId, scenario, mode));
	if (existingId) {
		const s = await load(kv, existingId);
		if (s && s.studentId === studentId && s.engine.status === 'running') {
			if (tick(s.engine, now)) await persistEnd(db, kv, s);
			else if (opts.fresh || now - lastActive(s) > RESUME_WINDOW_MS) {
				abort(s.engine, now);
				await persistEnd(db, kv, s);
			} else return payload(db, s, now);
		}
	}

	const [row] = await db
		.select({ assignment, set: taskSet, studentSettings: student.settings })
		.from(assignment)
		.innerJoin(taskSet, eq(taskSet.id, assignment.setId))
		.innerJoin(student, eq(student.id, assignment.studentId))
		.where(and(eq(assignment.id, assignmentId), eq(assignment.studentId, studentId)));
	if (!row) throw new RunError('not_available', 'Diese Aufgabe ist nicht verfügbar.');

	const items = await db
		.select({ item: schema.taskSetItem, task: schema.task })
		.from(schema.taskSetItem)
		.innerJoin(schema.task, eq(schema.task.id, schema.taskSetItem.taskId))
		.where(eq(schema.taskSetItem.setId, row.set.id))
		.orderBy(asc(schema.taskSetItem.position));
	if (items.length === 0) throw new RunError('no_tasks', 'Dieses Set enthält noch keine Aufgaben.');

	const runLevel = resolveSettings({
		set: row.set.settings,
		student: row.studentSettings,
		assignment: row.assignment.settings
	}).values;
	if (mode === 'time' && runLevel.targetTime <= 0)
		throw new RunError('no_target', 'Für dieses Rennen ist keine Zielzeit eingestellt.');
	const tasks = items.map(({ item, task }) => ({
		id: task.id,
		content: task.content,
		settings: pickTaskSettings(
			resolveSettings({
				task: task.settings,
				set: row.set.settings,
				setItem: item.settings,
				student: row.studentSettings,
				assignment: row.assignment.settings
			}).values
		)
	}));

	const engine = createRun({ tasks, settings: runLevel, seed: randomSeed(), now, mode });
	const [r] = await db
		.insert(run)
		.values({
			assignmentId,
			studentId,
			setId: row.set.id,
			status: 'running',
			mode,
			scenario,
			startedAt: new Date(now),
			tasksTotal: engine.uniqueTasks,
			settings: engine.settings as unknown as Record<string, unknown>
		})
		.returning({ id: run.id });
	const maze =
		scenario === 'maze'
			? { ...(await mazeFor(db, studentId, row.set.id)), choices: [] as Branch[] }
			: undefined;
	const stored: StoredRun = {
		runId: r.id,
		studentId,
		assignmentId,
		setId: row.set.id,
		engine,
		scenario,
		maze,
		lastActionAt: now
	};
	await save(kv, stored);
	await kv.set(activeKey(assignmentId, scenario, mode), r.id, RUN_TTL);
	return payload(db, stored, now);
}

/** Read-only: an unfinished run of this assignment, scenario and mode that can still be resumed. */
export async function findResumable(
	kv: Kv,
	studentId: string,
	assignmentId: string,
	mode: RunMode,
	now = Date.now(),
	scenario: GameScenario = 'race'
): Promise<{ runId: string; done: number; total: number } | null> {
	const id = await kv.get(activeKey(assignmentId, scenario, mode));
	if (!id) return null;
	const s = await load(kv, id);
	if (!s || s.studentId !== studentId || s.engine.status !== 'running') return null;
	if (now - lastActive(s) > RESUME_WINDOW_MS) return null;
	if (mode === 'time' && now - s.engine.startedAt >= s.engine.settings.targetTime * 1000)
		return null;
	return { runId: s.runId, done: s.engine.done, total: s.engine.total };
}

async function persistEvents(db: Db, runId: string, events: AnswerEventDraft[]) {
	if (events.length === 0) return;
	// A task may have been deleted while the run was going on.
	const ids = [...new Set(events.map((e) => e.taskId))];
	const existing = new Set(
		(
			await db.select({ id: schema.task.id }).from(schema.task).where(inArray(schema.task.id, ids))
		).map((r) => r.id)
	);
	await db.insert(answerEvent).values(
		events.map((e) => ({
			runId,
			taskId: existing.has(e.taskId) ? e.taskId : null,
			taskSnapshot: e.taskSnapshot,
			family: e.family,
			seq: e.seq,
			kind: e.kind,
			given: e.given,
			correct: e.correct,
			attempt: e.attempt,
			presentation: e.presentation,
			round: e.round,
			step: e.step,
			steps: e.steps,
			hintShown: e.hintShown,
			solutionShown: e.solutionShown,
			ms: e.ms,
			errorPattern: e.errorPattern
		}))
	);
}

async function awardTrophy(db: Db, s: StoredRun, durationMs: number | null) {
	const mode = s.engine.mode ?? 'normal';
	const scenario = gameOf(s.scenario);
	const kind = awardFor(scenario, mode);
	if (!kind) return;
	const [wrong] = await db
		.select({ n: sql<number>`count(*)::int` })
		.from(answerEvent)
		.where(
			and(
				eq(answerEvent.runId, s.runId),
				inArray(answerEvent.kind, ['answer', 'unknown']),
				eq(answerEvent.correct, false)
			)
		);
	const [set] = await db
		.select({ name: taskSet.name })
		.from(taskSet)
		.where(eq(taskSet.id, s.setId));
	let meta: AwardMeta = {};
	if (scenario === 'rocket') meta = await nextSighting(db, s.studentId, s.setId, s.engine.seed);
	if (scenario === 'maze' && s.maze)
		meta = {
			seed: s.maze.seed,
			world: s.maze.world,
			n: s.engine.uniqueTasks,
			choices: [...s.maze.choices]
		};
	await db
		.insert(trophy)
		.values({
			studentId: s.studentId,
			runId: s.runId,
			kind,
			mode,
			scenario,
			setId: s.setId,
			meta,
			setName: set?.name ?? '',
			durationMs,
			mistakes: wrong?.n ?? 0,
			targetMs: mode === 'time' ? s.engine.settings.targetTime * 1000 : null,
			earnedAt: new Date(s.engine.finishedAt ?? Date.now())
		})
		.onConflictDoNothing();
}

async function persistEnd(db: Db, kv: Kv, s: StoredRun) {
	const res = result(s.engine);
	await db
		.update(run)
		.set({
			status: s.engine.status,
			finishedAt: new Date(s.engine.finishedAt ?? Date.now()),
			durationMs: res?.durationMs ?? null,
			stars: res?.stars ?? null,
			tasksDone: s.engine.done,
			firstTryCorrect: s.engine.firstTry,
			timeline: s.engine.timeline
		})
		.where(eq(run.id, s.runId));
	if (s.engine.status === 'finished') await awardTrophy(db, s, res?.durationMs ?? null);
	await kv.del(activeKey(s.assignmentId, gameOf(s.scenario), s.engine.mode ?? 'normal'));
	await save(kv, s); // keep result viewable for a while
}

/** `actionId` lets the server ignore a retried request that was already applied. */
export type RunAction =
	| { type: 'answer'; key: string; value: string; ms: number | null; actionId?: string }
	| { type: 'timeout'; key: string; actionId?: string }
	| { type: 'show'; key: string; actionId?: string }
	| { type: 'unknown'; key: string; actionId?: string }
	| { type: 'proceed'; key: string; actionId?: string }
	| { type: 'choose'; fork: number; branch: Branch; actionId?: string }
	| { type: 'tick' }
	| { type: 'abort'; actionId?: string };

export async function act(
	db: Db,
	kv: Kv,
	studentId: string,
	runId: string,
	action: RunAction,
	now = Date.now()
): Promise<RunPayload & { feedback: Feedback }> {
	return withLock(runId, async () => {
		const s = await load(kv, runId);
		if (!s || s.studentId !== studentId) throw new RunError('not_found', 'Rennen nicht gefunden.');
		if (action.type !== 'tick' && action.actionId && s.lastAction?.id === action.actionId) {
			return { ...(await payload(db, s, now)), feedback: s.lastAction.feedback };
		}
		const wasRunning = s.engine.status === 'running';
		let feedback: Feedback = { outcome: 'ignored' };
		let events: AnswerEventDraft[] = [];
		const waiting = mazeWaiting(s);
		if (action.type === 'choose') {
			if (waiting !== null && waiting === action.fork && s.maze) {
				const layout = buildMaze(s.maze.seed, s.maze.world, s.engine.uniqueTasks);
				s.maze.choices.push(action.branch);
				addBonus(s.engine, forkBonus(layout, waiting, action.branch), now);
				restartTaskClock(s.engine, now);
				feedback = { outcome: 'chosen' };
			}
		} else if (waiting !== null && action.type !== 'tick' && action.type !== 'abort') {
			// labyrinth: no task before the child has chosen the way
		} else if (action.type === 'answer') {
			({ feedback, events } = answer(s.engine, action, now));
		} else if (action.type === 'timeout') {
			({ feedback, events } = timeout(s.engine, action, now));
		} else if (action.type === 'show') {
			({ feedback, events } = show(s.engine, action, now));
		} else if (action.type === 'unknown') {
			({ feedback, events } = unknown(s.engine, action, now));
		} else if (action.type === 'proceed') {
			({ feedback, events } = proceed(s.engine, action, now));
		} else if (action.type === 'tick') {
			tick(s.engine, now);
		} else {
			abort(s.engine, now);
		}
		s.lastActionAt = now;
		if (action.type !== 'tick' && action.actionId) s.lastAction = { id: action.actionId, feedback };
		await persistEvents(db, runId, events);
		if (wasRunning && s.engine.status !== 'running') {
			await persistEnd(db, kv, s);
		} else {
			await save(kv, s);
			if (events.length) {
				await db
					.update(run)
					.set({ tasksDone: s.engine.done, firstTryCorrect: s.engine.firstTry })
					.where(eq(run.id, runId));
			}
		}
		return { ...(await payload(db, s, now)), feedback };
	});
}

export async function getRunPayload(
	db: Db,
	kv: Kv,
	studentId: string,
	runId: string,
	now = Date.now()
) {
	const s = await load(kv, runId);
	if (!s || s.studentId !== studentId) return null;
	if (s.engine.status === 'running' && tick(s.engine, now)) await persistEnd(db, kv, s);
	return payload(db, s, now);
}

/** Aborts all runs of an assignment that are still going on (e.g. after the progress was reset). */
export async function abortActiveRuns(db: Db, kv: Kv, assignmentId: string, now = Date.now()) {
	for (const scenario of GAME_SCENARIOS) {
		for (const mode of RUN_MODES) {
			const id = await kv.get(activeKey(assignmentId, scenario, mode));
			if (!id) continue;
			const s = await load(kv, id);
			if (s && s.engine.status === 'running') {
				abort(s.engine, now);
				await persistEnd(db, kv, s);
			} else {
				await kv.del(activeKey(assignmentId, scenario, mode));
			}
		}
	}
}

/** Marks runs as aborted that were left open (e.g. Redis state expired). */
export async function cleanupStaleRuns(db: Db) {
	await db
		.update(run)
		.set({ status: 'aborted', finishedAt: sql`now()` })
		.where(and(eq(run.status, 'running'), sql`${run.startedAt} < now() - interval '1 day'`));
}
