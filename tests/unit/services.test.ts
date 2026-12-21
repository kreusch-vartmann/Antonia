import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '../helpers/db';
import { MemoryKv } from '#lib/server/kv/types.ts';
import type { Db } from '#lib/server/db/types.ts';
import {
	createTeacher,
	enableTotp,
	login,
	verifySecondFactor,
	ValidationError
} from '#lib/server/services/accounts.ts';
import {
	createStudent,
	deleteStudent,
	getStudent,
	listStudents,
	resetStudentPassword,
	revealStudentPassword,
	updateStudent
} from '#lib/server/services/students.ts';
import {
	listShares,
	requireOwner,
	shareStudent,
	studentAccess,
	unshareStudent
} from '#lib/server/services/access.ts';
import {
	createTeacherByAdmin,
	listTeachers,
	resetTeacherPassword,
	setActive,
	setRole,
	transferStudents
} from '#lib/server/services/teachers.ts';
import { createTasks, deleteTasks } from '#lib/server/services/tasks.ts';
import {
	assign,
	createSet,
	activeAssignmentsForChild,
	listAssignmentsForSet,
	listAssignmentsForStudent,
	groupRaces,
	listSets,
	racesForStudent,
	updateAssignment
} from '#lib/server/services/sets.ts';
import { assignmentOverview } from '#lib/server/services/assignmentOverview.ts';
import { resetProgress } from '#lib/server/services/progress.ts';
import {
	act,
	findResumable,
	RESUME_WINDOW_MS,
	startOrResumeRun,
	type RunPayload
} from '#lib/server/services/runs.ts';
import { eq, sql } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { listTrophies, trophyDetail } from '#lib/server/services/trophies.ts';
import { cleanModes, RUN_MODES, type RunMode } from '#lib/domain/modes.ts';
import { exportCsv, overview, studentReport, type Period } from '#lib/server/services/analytics.ts';
import {
	typicalInputMs,
	setRunTimingExcluded,
	suggestTargets
} from '#lib/server/services/timing.ts';
import { getPreferences, updatePreferences } from '#lib/server/services/preferences.ts';
import { suggestTargetSeconds } from '#lib/domain/timing.ts';
import { generateMultiplicationRow } from '#lib/domain/generators.ts';
import { generateTotpSecret, totpAt } from '#lib/server/auth/totp.ts';
import { schema } from '#lib/server/db/types.ts';
import { createSession, destroyAllSessions, validateSession } from '#lib/server/auth/session.ts';
import { alienAlbum, unlockAliens } from '#lib/server/services/aliens.ts';
import { mazeFor } from '#lib/server/services/maze.ts';
import {
	MAZE_WORLDS,
	MIN_CHANGED_FORKS,
	buildMaze,
	shortSides,
	walk,
	type Branch
} from '#lib/domain/maze.ts';
import { ALIENS } from '#lib/domain/aliens.ts';
import type { AssignScenario, GameScenario } from '#lib/domain/scenarios.ts';
import type { Feedback } from '#lib/domain/run/engine.ts';

const SECRET = 'x'.repeat(40);

/** A period that contains every run, for the evaluation tests. */
const ALL: Period = { from: '2000-01-01', to: '2999-12-31' };

/** The visible calculation of the current task without the gap, e.g. "1 · 5 =". */
function exprText(p: RunPayload): string {
	return p.view
		.current!.presentation.parts.filter((x) => x.kind !== 'gap')
		.map((x) => (x as { value: string }).value)
		.join(' ');
}
let db: Db;
let close: () => Promise<void>;
let kv: MemoryKv;

beforeEach(async () => {
	({ db, close } = await createTestDb());
	kv = new MemoryKv();
});
afterEach(async () => close());

async function teacher(name = 'lehrerin') {
	return createTeacher(db, {
		username: name,
		displayName: 'Frau Test',
		password: 'sehr-geheim-123'
	});
}

describe('accounts', () => {
	it('logs in teacher and student, rejects wrong passwords', async () => {
		const t = await teacher();
		await createStudent(db, t, { firstName: 'Mia', username: 'mia', password: 'sonne12' });
		expect(
			await login(db, kv, { username: 'Lehrerin', password: 'sehr-geheim-123', ip: '1' })
		).toMatchObject({
			ok: true,
			role: 'teacher',
			needs2fa: false
		});
		expect(await login(db, kv, { username: 'mia', password: 'sonne12', ip: '1' })).toMatchObject({
			ok: true,
			role: 'student'
		});
		expect(await login(db, kv, { username: 'mia', password: 'falsch', ip: '1' })).toMatchObject({
			ok: false
		});
		expect(await login(db, kv, { username: 'gibtsnicht', password: 'x', ip: '1' })).toMatchObject({
			ok: false
		});
	});

	it('locks an account after 5 failures', async () => {
		const t = await teacher();
		await createStudent(db, t, { firstName: 'Mia', username: 'mia', password: 'sonne12' });
		for (let i = 0; i < 5; i++) await login(db, kv, { username: 'mia', password: 'nein', ip: '2' });
		const r = await login(db, kv, { username: 'mia', password: 'sonne12', ip: '2' });
		expect(r).toMatchObject({ ok: false, error: 'locked' });
	});

	it('enforces unique usernames across teachers and students', async () => {
		const t = await teacher();
		await expect(
			createStudent(db, t, { firstName: 'X', username: 'lehrerin', password: 'abcd' })
		).rejects.toBeInstanceOf(ValidationError);
	});

	it('supports TOTP, prevents code reuse and accepts recovery codes once', async () => {
		const t = await teacher();
		const secret = generateTotpSecret();
		const code = totpAt(secret, Math.floor(Date.now() / 30_000));
		const recovery = await enableTotp(db, SECRET, t, secret, code);
		expect(recovery).toHaveLength(8);
		expect(
			(await login(db, kv, { username: 'lehrerin', password: 'sehr-geheim-123', ip: '3' })) as {
				needs2fa: boolean;
			}
		).toMatchObject({ needs2fa: true });
		const now = totpAt(secret, Math.floor(Date.now() / 30_000));
		expect((await verifySecondFactor(db, kv, SECRET, t, now)).ok).toBe(true);
		expect((await verifySecondFactor(db, kv, SECRET, t, now)).ok).toBe(false); // replay
		expect((await verifySecondFactor(db, kv, SECRET, t, recovery![0])).ok).toBe(true);
		expect((await verifySecondFactor(db, kv, SECRET, t, recovery![0])).ok).toBe(false);
	});

	it('failed logins of a whole class on one school IP do not lock out a correct login', async () => {
		await teacher();
		for (let i = 0; i < 40; i++)
			await login(db, kv, { username: `kind${i}`, password: 'falsch', ip: 'schule' });
		expect(
			await login(db, kv, { username: 'lehrerin', password: 'sehr-geheim-123', ip: 'schule' })
		).toMatchObject({ ok: true });
	});

	it('sessions can be revoked for all devices', async () => {
		const token = await createSession(kv, 'student', 'abc');
		expect(await validateSession(kv, token)).toMatchObject({ userId: 'abc' });
		await destroyAllSessions(kv, 'student', 'abc');
		expect(await validateSession(kv, token)).toBeNull();
	});
});

describe('tenant isolation', () => {
	it('a teacher cannot see or delete students of another teacher', async () => {
		const a = await teacher('lehrer.a');
		const b = await teacher('lehrer.b');
		const s = await createStudent(db, a, { firstName: 'Ben', username: 'ben', password: 'abcd' });
		expect(await getStudent(db, b, s)).toBeNull();
		expect(await listStudents(db, b)).toHaveLength(0);
		expect(await deleteStudent(db, b, s)).toBe(false);
		expect(await getStudent(db, a, s)).not.toBeNull();
	});
});

describe('full flow: set → assignment → race → evaluation', () => {
	it('runs the 5 times table race and stores results', async () => {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12',
			settings: { readAloud: 'auto' }
		});
		const drafts = generateMultiplicationRow({ row: 5, from: 1, to: 3 });
		const ids = await createTasks(
			db,
			t,
			drafts.map((d) => ({ content: d.content, tags: d.tags, origin: d.origin }))
		);
		const setId = await createSet(db, t, {
			name: '5er-Reihe',
			taskIds: ids,
			settings: { hintAfter: 1 }
		});
		await assign(db, t, { setId, studentIds: [s] });

		const [a] = await activeAssignmentsForChild(db, s);
		expect(a.setName).toBe('5er-Reihe');

		const T = Date.now();
		let p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		expect(p.settings.readAloud).toBe('auto');
		expect(exprText(p)).toBe('1 · 5 =');

		// resume returns the same run
		const again = await startOrResumeRun(db, kv, s, a.id, 'normal', T + 500);
		expect(again.runId).toBe(p.runId);

		// first task wrong once (neighbor error), then right
		let r = await act(
			db,
			kv,
			s,
			p.runId,
			{ type: 'answer', key: p.view.current!.key, value: '10', ms: 2000 },
			2000
		);
		expect(r.feedback.outcome).toBe('wrong');
		expect(r.view.current?.hint).not.toBeNull();
		r = await act(
			db,
			kv,
			s,
			p.runId,
			{ type: 'answer', key: r.view.current!.key, value: '5', ms: 1000 },
			3000
		);
		expect(r.feedback.outcome).toBe('correct');
		p = r;
		while (p.view.status === 'running') {
			const c = p.view.current!;
			const value = String(eval(exprText(p).replace('·', '*').replace('=', '')));
			p = await act(db, kv, s, p.runId, { type: 'answer', key: c.key, value, ms: 800 }, T + 4000);
		}
		expect(p.view.status).toBe('finished');
		expect(p.view.result).toMatchObject({ tasks: 3, firstTry: 2, stars: 2 });

		// other students cannot act on this run
		const other = await createStudent(db, t, {
			firstName: 'Tom',
			username: 'tom',
			password: 'abcd'
		});
		await expect(act(db, kv, other, p.runId, { type: 'tick' })).rejects.toBeInstanceOf(
			ValidationError
		);

		const [setRow] = await listSets(db, t);
		expect(setRow).toMatchObject({ items: 3, assignments: 1 });
		expect((await listAssignmentsForSet(db, t, setId))[0]).toMatchObject({ runs: 1, bestStars: 2 });
		expect((await listAssignmentsForStudent(db, t, s))[0]).toMatchObject({ runs: 1, bestStars: 2 });
		expect((await activeAssignmentsForChild(db, s))[0]).toMatchObject({
			items: 3,
			runs: 1,
			bestStars: 2
		});
		const ov = await overview(db, t, ALL);
		expect(ov.find((o) => o.id === s)).toMatchObject({ runs: 1, tasks: 3, firstTry: 2 });

		const report = await studentReport(db, t, s, ALL);
		expect(report.tasks).toBe(3);
		expect(report.firstTry).toBe(2);
		expect(report.patterns).toEqual([{ pattern: 'neighbor', count: 1 }]);
		expect(report.runs[0]).toMatchObject({ status: 'finished', stars: 2, tasksTotal: 3 });
		// median per input: the correct answers took 1000, 800 and 800 ms (the wrong one does not count)
		expect(report.medianMs).toBe(800);

		const csv = await exportCsv(db, t, [s]);
		expect(csv.split('\r\n')[0]).toContain('Datum;Kind;Set;Aufgabe');
		expect(csv).toContain('1 · 5 = ?');

		// deleting the child removes all results
		await deleteStudent(db, t, s);
		expect((await studentReport(db, t, s, ALL)).tasks).toBe(0);
	});
});

describe('race modes and trophies', () => {
	async function fixture(assignmentSettings = {}) {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const drafts = generateMultiplicationRow({ row: 5, from: 1, to: 2 });
		const ids = await createTasks(
			db,
			t,
			drafts.map((d) => ({ content: d.content, tags: d.tags, origin: d.origin }))
		);
		const setId = await createSet(db, t, { name: '5er-Reihe', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s], settings: assignmentSettings });
		const [a] = await activeAssignmentsForChild(db, s);
		return { t, s, a };
	}

	const answerCurrent = (s: string, p: RunPayload, now: number, wrong = false) => {
		const c = p.view.current!;
		const value = wrong ? '999' : String(eval(exprText(p).replace('·', '*').replace('=', '')));
		return act(db, kv, s, p.runId, { type: 'answer', key: c.key, value, ms: 500 }, now);
	};

	async function drive(s: string, assignmentId: string, mode: RunMode, T: number) {
		let p: RunPayload = await startOrResumeRun(db, kv, s, assignmentId, mode, T);
		let n = 0;
		while (p.view.status === 'running') p = await answerCurrent(s, p, T + 1000 * ++n);
		return p;
	}

	it('awards a bronze trophy for a normal race, with the set name', async () => {
		const { s, a } = await fixture();
		const p = await drive(s, a.id, 'normal', Date.now());
		expect(p.view.status).toBe('finished');
		const list = await listTrophies(db, s);
		expect(list).toHaveLength(1);
		expect(list[0]).toMatchObject({ kind: 'bronze', mode: 'normal', setName: '5er-Reihe' });
	});

	it('flawless: a mistake ends the run without a trophy, a clean run gets silver', async () => {
		const { s, a } = await fixture();
		const T = Date.now();
		let p = await startOrResumeRun(db, kv, s, a.id, 'flawless', T);
		const crash = await answerCurrent(s, p, T + 1000, true);
		p = crash;
		expect(crash.view.status).toBe('failed');
		expect(crash.feedback.failed).toBe(true);
		expect(await listTrophies(db, s)).toHaveLength(0);

		// the next attempt starts from scratch
		const next = await startOrResumeRun(db, kv, s, a.id, 'flawless', T + 2000);
		expect(next.runId).not.toBe(p.runId);
		expect(next.view).toMatchObject({ status: 'running', done: 0 });

		p = await drive(s, a.id, 'flawless', T + 3000);
		expect(p.view.status).toBe('finished');
		expect(p.runId).toBe(next.runId);
		expect(await listTrophies(db, s)).toMatchObject([{ kind: 'silver', mode: 'flawless' }]);
	});

	it('time race is not available without a target time', async () => {
		const { s, a } = await fixture();
		expect(a.targetTime).toBe(0);
		expect(a.modes).toEqual(['normal', 'flawless', 'record']);
		await expect(startOrResumeRun(db, kv, s, a.id, 'time', Date.now())).rejects.toBeInstanceOf(
			ValidationError
		);
	});

	it('time race awards gold with the time when the finish is reached in time', async () => {
		const { s, a } = await fixture({ targetTime: 60 });
		expect(a.targetTime).toBe(60);
		const T = Date.now();
		const start = await startOrResumeRun(db, kv, s, a.id, 'time', T);
		expect(start.settings).toMatchObject({ targetTime: 60 });

		// too slow: no trophy
		const late = await act(db, kv, s, start.runId, { type: 'tick' }, T + 61_000);
		expect(late.view.status).toBe('timeUp');
		expect(await listTrophies(db, s)).toHaveLength(0);

		// mistakes allowed when fast enough
		let p = await startOrResumeRun(db, kv, s, a.id, 'time', T + 100_000);
		p = await answerCurrent(s, p, T + 101_000, true);
		expect(p.view.status).toBe('running');
		let n = 1;
		while (p.view.status === 'running') p = await answerCurrent(s, p, T + 101_000 + 1000 * ++n);
		expect(p.view.status).toBe('finished');
		const [gold] = await listTrophies(db, s);
		expect(gold).toMatchObject({ kind: 'gold', mode: 'time', targetMs: 60_000 });
		expect(gold.durationMs).toBeLessThan(60_000);
	});

	it('every successful race gives a new trophy, newest first', async () => {
		const { s, a } = await fixture({ targetTime: 600 });
		const T = Date.now();
		await drive(s, a.id, 'normal', T);
		await drive(s, a.id, 'flawless', T + 100_000);
		await drive(s, a.id, 'time', T + 200_000);
		await drive(s, a.id, 'normal', T + 300_000);
		expect((await listTrophies(db, s)).map((x) => x.kind)).toEqual([
			'bronze',
			'gold',
			'silver',
			'bronze'
		]);
		// a finished run is never rewarded twice
		const [run] = await db.select().from(schema.run).limit(1);
		await expect(
			db.insert(schema.trophy).values({
				studentId: s,
				runId: run.id,
				kind: 'bronze',
				mode: 'normal',
				setName: 'x'
			})
		).rejects.toThrow();
	});

	it('trophies are deleted together with the child', async () => {
		const { t, s, a } = await fixture();
		await drive(s, a.id, 'normal', Date.now());
		await deleteStudent(db, t, s);
		expect(await listTrophies(db, s)).toHaveLength(0);
	});

	it('stores the number of mistakes and shows the whole race with tips for wrong answers', async () => {
		const { t, s, a } = await fixture();
		const T = Date.now();
		let p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		p = await answerCurrent(s, p, T + 1000, true); // wrong
		p = await answerCurrent(s, p, T + 2000, true); // wrong again (solution shown)
		let n = 2;
		while (p.view.status === 'running') p = await answerCurrent(s, p, T + 2000 + 1000 * ++n);
		const [row] = await listTrophies(db, s);
		expect(row.mistakes).toBe(2);

		const detail = await trophyDetail(db, s, row.id);
		expect(detail?.trophy).toMatchObject({ kind: 'bronze', setName: '5er-Reihe', mistakes: 2 });
		expect(detail?.tasks.map((x) => x.text)).toEqual(['1 · 5 = 5', '2 · 5 = 10']);
		expect(detail?.tasks[0].wrong).toEqual(['999', '999']);
		expect(detail?.tasks[0].hint?.visual).toBeTruthy();
		expect(detail?.tasks[1].wrong).toEqual([]);
		expect(detail?.tasks[1].hint).toBeNull();

		// another child cannot open the trophy
		const other = await createStudent(db, t, {
			firstName: 'Tom',
			username: 'tom',
			password: 'abcd'
		});
		expect(await trophyDetail(db, other, row.id)).toBeNull();
	});

	it('the teacher decides which race modes the child may use', async () => {
		const { t, s, a } = await fixture({ targetTime: 600 });
		expect(a.modes).toEqual(['normal', 'flawless', 'record', 'time']);

		await updateAssignment(db, t, a.id, { modes: ['flawless'], settings: { targetTime: 600 } });
		const [only] = await activeAssignmentsForChild(db, s);
		expect(only.modes).toEqual(['flawless']);
		await expect(startOrResumeRun(db, kv, s, a.id, 'normal')).rejects.toBeInstanceOf(
			ValidationError
		);
		await expect(startOrResumeRun(db, kv, s, a.id, 'time')).rejects.toBeInstanceOf(ValidationError);
		expect((await startOrResumeRun(db, kv, s, a.id, 'flawless')).view.mode).toBe('flawless');

		await expect(updateAssignment(db, t, a.id, { modes: [] })).rejects.toBeInstanceOf(
			ValidationError
		);
		const list = await listAssignmentsForStudent(db, t, s);
		expect(list[0].modes).toEqual(['flawless']);
	});

	it('the time race needs a target time: the teacher is asked for it', async () => {
		const { t, s, a } = await fixture(); // no target time
		await expect(
			updateAssignment(db, t, a.id, { modes: ['time'], settings: {} })
		).rejects.toBeInstanceOf(ValidationError);
		await updateAssignment(db, t, a.id, { modes: ['time'], settings: { targetTime: 90 } });
		expect((await activeAssignmentsForChild(db, s))[0]).toMatchObject({
			modes: ['time'],
			targetTime: 90
		});
		// a leftover without target time (old data) is never offered to the child
		await db.update(schema.assignment).set({ settings: {} });
		expect((await activeAssignmentsForChild(db, s))[0].modes).toEqual([]);
	});

	it('new assignments can be restricted to certain modes right away', async () => {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const ids = await createTasks(
			db,
			t,
			generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
				content: d.content,
				tags: d.tags,
				origin: d.origin
			}))
		);
		const setId = await createSet(db, t, { name: 'Set', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s], modes: ['normal'] });
		expect((await activeAssignmentsForChild(db, s))[0].modes).toEqual(['normal']);
		await expect(assign(db, t, { setId, studentIds: [s], modes: [] })).rejects.toBeInstanceOf(
			ValidationError
		);
	});

	it('groups several assignments of one set into one race with its variants', async () => {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const ids = await createTasks(
			db,
			t,
			generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
				content: d.content,
				tags: d.tags,
				origin: d.origin
			}))
		);
		const setId = await createSet(db, t, { name: 'Set', description: 'Beschr', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s], settings: { targetTime: 120 } });
		await assign(db, t, { setId, studentIds: [s], settings: { targetTime: 60 } });
		const groups = groupRaces(await activeAssignmentsForChild(db, s));
		expect(groups).toHaveLength(1);
		expect(groups[0]).toMatchObject({ setName: 'Set', description: 'Beschr' });
		expect(groups[0].variants.map((v) => [v.mode, v.targetTime])).toEqual([
			['normal', 0],
			['flawless', 0],
			['record', 0],
			['time', 60],
			['time', 120]
		]);
	});

	it('race against the best time: locked until a flawless race was finished, then the ghost drives along', async () => {
		const { t, s, a } = await fixture({ targetTime: 600 });
		await updateAssignment(db, t, a.id, {
			modes: ['normal', 'flawless', 'record', 'time'],
			settings: { targetTime: 600 }
		});
		const T = Date.now();

		// no reference yet
		expect((await activeAssignmentsForChild(db, s))[0].best).toBeNull();
		await expect(startOrResumeRun(db, kv, s, a.id, 'record', T)).rejects.toBeInstanceOf(
			ValidationError
		);

		// a normal race is no reference
		await drive(s, a.id, 'normal', T);
		expect((await activeAssignmentsForChild(db, s))[0].best).toBeNull();

		// the first flawless race creates it
		const first = await drive(s, a.id, 'flawless', T + 10_000);
		expect(first.view.status).toBe('finished');
		expect(first.best).toBeNull(); // nothing earlier to compare with
		const [after] = await activeAssignmentsForChild(db, s);
		expect(after.best).toMatchObject({ durationMs: first.view.result!.durationMs });
		expect(groupRaces([after])[0].variants.find((v) => v.mode === 'record')!.best).not.toBeNull();

		// the race against the best time shows the ghost and the reference; no trophy is awarded
		const start = await startOrResumeRun(db, kv, s, a.id, 'record', T + 100_000);
		expect(start.ghost!.at(-1)![1]).toBe(1);
		expect(start.best!.durationMs).toBe(first.view.result!.durationMs);
		expect(start.settings).not.toHaveProperty('ghost');
		let p = start;
		let n = 0;
		// faster than the reference: 100 ms per answer
		while (p.view.status === 'running') p = await answerCurrent(s, p, T + 100_000 + 100 * ++n);
		expect(p.view.status).toBe('finished');
		expect(p.view.result!.durationMs).toBeLessThan(start.best!.durationMs);
		expect(p.best!.durationMs).toBe(start.best!.durationMs); // still the earlier reference
		expect((await listTrophies(db, s)).map((x) => x.mode).sort()).toEqual(['flawless', 'normal']);
		expect((await activeAssignmentsForChild(db, s))[0].best!.durationMs).toBe(
			p.view.result!.durationMs
		);

		// a mistake ends the race (engine failure)
		const fail = await startOrResumeRun(db, kv, s, a.id, 'record', T + 200_000);
		const bad = await answerCurrent(s, fail, T + 201_000, true);
		expect(bad.view.status).toBe('failed');

		// the time race has no ghost
		const time = await startOrResumeRun(db, kv, s, a.id, 'time', T + 300_000);
		expect(time.ghost).toBeNull();
		expect(time.best).toBeNull();
	});

	it('"Bestzeit jagen" can only be assigned together with "Fehlerfrei"', async () => {
		const { t, a } = await fixture();
		await expect(
			updateAssignment(db, t, a.id, { modes: ['normal', 'record'] })
		).rejects.toBeInstanceOf(ValidationError);
		await updateAssignment(db, t, a.id, { modes: ['flawless', 'record'] });
	});
});

describe('resuming and retrying runs', () => {
	async function fixture() {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const drafts = generateMultiplicationRow({ row: 5, from: 1, to: 3 });
		const ids = await createTasks(
			db,
			t,
			drafts.map((d) => ({ content: d.content, tags: d.tags, origin: d.origin }))
		);
		const setId = await createSet(db, t, { name: '5er-Reihe', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s] });
		const [a] = await activeAssignmentsForChild(db, s);
		return { t, s, a, ids };
	}
	const runStatus = async (id: string) =>
		(await db.select().from(schema.run).where(eq(schema.run.id, id)))[0].status;

	it('does not resume a run that was left alone for more than 10 minutes', async () => {
		const { s, a } = await fixture();
		const T = Date.now();
		const old = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		const later = T + RESUME_WINDOW_MS + 1000;
		expect(await findResumable(kv, s, a.id, 'normal', later)).toBeNull();
		const next = await startOrResumeRun(db, kv, s, a.id, 'normal', later);
		expect(next.runId).not.toBe(old.runId);
		expect(await runStatus(old.runId)).toBe('aborted');
	});

	it('resumes a run after a short break, unless a fresh start is requested', async () => {
		const { s, a } = await fixture();
		const T = Date.now();
		const first = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		expect(await findResumable(kv, s, a.id, 'normal', T + 5 * 60_000)).toMatchObject({
			runId: first.runId,
			done: 0,
			total: 3
		});
		const again = await startOrResumeRun(db, kv, s, a.id, 'normal', T + 5 * 60_000);
		expect(again.runId).toBe(first.runId);
		const fresh = await startOrResumeRun(db, kv, s, a.id, 'normal', T + 5 * 60_000, {
			fresh: true
		});
		expect(fresh.runId).not.toBe(first.runId);
		expect(await runStatus(first.runId)).toBe('aborted');
	});

	it('actions keep a run alive: the window starts at the last action', async () => {
		const { s, a } = await fixture();
		const T = Date.now();
		const p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		await act(db, kv, s, p.runId, { type: 'tick' }, T + 9 * 60_000);
		const again = await startOrResumeRun(db, kv, s, a.id, 'normal', T + 15 * 60_000);
		expect(again.runId).toBe(p.runId);
	});

	it('a retried answer with the same action id is counted once', async () => {
		const { s, a } = await fixture();
		const T = Date.now();
		const p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		const action = {
			type: 'answer' as const,
			key: p.view.current!.key,
			value: '999',
			ms: 500,
			actionId: 'retry-1234567'
		};
		const r1 = await act(db, kv, s, p.runId, action, T + 1000);
		const r2 = await act(db, kv, s, p.runId, action, T + 2000);
		expect(r1.feedback.outcome).toBe('wrong');
		expect(r2.feedback).toEqual(r1.feedback);
		const events = await db
			.select()
			.from(schema.answerEvent)
			.where(eq(schema.answerEvent.runId, p.runId));
		expect(events).toHaveLength(1);
	});

	it('accepts answers although a task was deleted during the run', async () => {
		const { s, a, t, ids } = await fixture();
		const T = Date.now();
		const p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		await deleteTasks(db, t, ids);
		const r = await act(
			db,
			kv,
			s,
			p.runId,
			{ type: 'answer', key: p.view.current!.key, value: '999', ms: 500 },
			T + 1000
		);
		expect(r.feedback.outcome).toBe('wrong');
		const [event] = await db
			.select()
			.from(schema.answerEvent)
			.where(eq(schema.answerEvent.runId, p.runId));
		expect(event.taskId).toBeNull();
	});

	it('accepts long answer times (a run left open for hours)', async () => {
		const { s, a } = await fixture();
		const T = Date.now();
		const p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		const r = await act(
			db,
			kv,
			s,
			p.runId,
			{ type: 'answer', key: p.view.current!.key, value: '5', ms: 5_000_000 },
			T + 1000
		);
		expect(r.feedback.outcome).toBe('correct');
	});
});

describe('rounds, progress reset and bundled assignments', () => {
	async function fixture(assignmentSettings = {}) {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const drafts = generateMultiplicationRow({ row: 5, from: 1, to: 3 });
		const ids = await createTasks(
			db,
			t,
			drafts.map((d) => ({ content: d.content, tags: d.tags, origin: d.origin }))
		);
		const setId = await createSet(db, t, { name: '5er-Reihe', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s], settings: assignmentSettings });
		const [a] = await activeAssignmentsForChild(db, s);
		return { t, s, a, setId };
	}
	async function finish(s: string, assignmentId: string, mode: RunMode, T: number) {
		let p: RunPayload = await startOrResumeRun(db, kv, s, assignmentId, mode, T);
		let n = 0;
		while (p.view.status === 'running') {
			const value = String(eval(exprText(p).replace('·', '*').replace('=', '')));
			p = await act(
				db,
				kv,
				s,
				p.runId,
				{ type: 'answer', key: p.view.current!.key, value, ms: 500 },
				T + 1000 * ++n
			);
		}
		return p;
	}

	it('practises all tasks twice when the assignment says so', async () => {
		const { s, a, t } = await fixture({ rounds: 2 });
		const T = Date.now();
		const start = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		expect(start.view.total).toBe(6);
		const p = await finish(s, a.id, 'normal', T);
		expect(p.view.result).toMatchObject({ tasks: 6, firstTry: 6, stars: 3 });
		const events = await db
			.select()
			.from(schema.answerEvent)
			.where(eq(schema.answerEvent.runId, p.runId));
		expect(events.filter((e) => e.round === 0)).toHaveLength(3);
		expect(events.filter((e) => e.round === 1)).toHaveLength(3);
		expect((await studentReport(db, t, s, ALL)).tasks).toBe(6);
	});

	it('resets the progress of the child only, the evaluation keeps every run', async () => {
		const { s, a, t, setId } = await fixture();
		const T = Date.now();
		await finish(s, a.id, 'flawless', T);
		await finish(s, a.id, 'normal', T + 100_000);
		let [active] = await activeAssignmentsForChild(db, s);
		expect(active.best).not.toBeNull();
		expect(active.starsByMode).toMatchObject({ flawless: 3, normal: 3 });

		// a run in progress is stopped, too
		const open = await startOrResumeRun(db, kv, s, a.id, 'normal', T + 200_000);
		await resetProgress(db, kv, t, s, setId, new Date(T + 300_000));
		[active] = await activeAssignmentsForChild(db, s);
		expect(active.best).toBeNull();
		expect(active.bestStars).toBeNull();
		expect(active.runs).toBe(0);
		expect(active.starsByMode).toEqual({});
		await expect(startOrResumeRun(db, kv, s, a.id, 'record', T + 310_000)).rejects.toBeInstanceOf(
			ValidationError
		);
		const [stopped] = await db.select().from(schema.run).where(eq(schema.run.id, open.runId));
		expect(stopped.status).toBe('aborted');

		// trophies and evaluation stay
		expect(await listTrophies(db, s)).toHaveLength(2);
		expect((await studentReport(db, t, s, ALL)).runs.length).toBeGreaterThanOrEqual(2);

		// a new run counts again
		await finish(s, a.id, 'flawless', T + 400_000);
		[active] = await activeAssignmentsForChild(db, s);
		expect(active.best).not.toBeNull();
		expect(active.starsByMode).toMatchObject({ flawless: 3 });
		expect(active.starsByMode.normal).toBeUndefined();
	});

	it('only the teacher of the child may reset the progress', async () => {
		const { s, setId } = await fixture();
		const other = await teacher('lehrer.b');
		await expect(resetProgress(db, kv, other, s, setId)).rejects.toBeInstanceOf(ValidationError);
	});

	it('bundles all assignments of a child per set', async () => {
		const { s, t, setId } = await fixture();
		await assign(db, t, { setId, studentIds: [s], settings: { targetTime: 90 }, modes: ['time'] });
		const races = await racesForStudent(db, t, s);
		expect(races).toHaveLength(1);
		expect(races[0]).toMatchObject({ setName: '5er-Reihe', archived: false });
		expect(races[0].assignments).toHaveLength(2);
		expect(races[0].assignments.every((a) => a.editable)).toBe(true);
		expect(races[0].assignments.map((a) => a.targetTime).sort()).toEqual([0, 90]);
	});

	it('sorts sets by number range', async () => {
		const { t } = await fixture();
		const add = await createTasks(db, t, [
			{
				content: { format: 'arithmetic', expr: { a: 8, op: '+', b: 7, gap: 'result' }, answer: 15 }
			}
		]);
		await createSet(db, t, { name: 'Plus mit Übergang', taskIds: add });
		await createSet(db, t, { name: 'Leer' });
		const sets = await listSets(db, t);
		expect(Object.fromEntries(sets.map((x) => [x.name, x.range]))).toEqual({
			'5er-Reihe': 'mult',
			'Plus mit Übergang': 'zr20-with',
			Leer: 'empty'
		});
	});
});

describe('decomposed tasks in a race', () => {
	it('count as one task in the evaluation and show the whole calculation in the case', async () => {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const ids = await createTasks(db, t, [
			{
				content: {
					format: 'arithmetic',
					expr: { a: 8, op: '+', b: 7, gap: 'result' },
					answer: 15,
					decompose: 'equation'
				}
			}
		]);
		const setId = await createSet(db, t, { name: 'Zerlegung', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		let p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		expect(p.view.current).toMatchObject({ step: 0, steps: 3 });
		for (const [i, value] of ['2', '5', '15'].entries()) {
			p = await act(
				db,
				kv,
				s,
				p.runId,
				{ type: 'answer', key: p.view.current!.key, value, ms: 1000 },
				T + 1000 * (i + 1)
			);
		}
		expect(p.view.status).toBe('finished');
		expect(p.view.result).toMatchObject({ tasks: 1, firstTry: 1, stars: 3 });

		const events = await db
			.select()
			.from(schema.answerEvent)
			.where(eq(schema.answerEvent.runId, p.runId));
		expect(events.map((e) => [e.step, e.steps, e.given]).sort()).toEqual([
			[0, 3, '2'],
			[1, 3, '5'],
			[2, 3, '15']
		]);
		const report = await studentReport(db, t, s, ALL);
		expect(report).toMatchObject({ tasks: 1, firstTry: 1 });
		// median per input: the three steps took 1000 ms each
		expect(report.medianMs).toBe(1000);

		const [trophy] = await listTrophies(db, s);
		const detail = await trophyDetail(db, s, trophy.id);
		expect(detail?.tasks.map((x) => x.text)).toEqual(['8 + 7 = 8 + 2 + 5 = 15']);
	});
});

describe('roles, sharing and visible passwords', () => {
	const PW_SECRET = 'geheimnis'.repeat(5);

	async function setup() {
		const admin = await teacher('admin.a');
		const other = await teacher('lehrer.b');
		const kid = await createStudent(
			db,
			admin,
			{ firstName: 'Mia', username: 'mia', password: 'sonne12' },
			PW_SECRET
		);
		return { admin, other, kid };
	}

	it('the first account is admin, later ones are teachers', async () => {
		const { admin, other } = await setup();
		const list = await listTeachers(db);
		expect(list.find((t) => t.id === admin)?.role).toBe('admin');
		expect(list.find((t) => t.id === other)?.role).toBe('teacher');
	});

	it('the migration makes the oldest existing account admin', async () => {
		const a = await teacher('alt.a');
		await new Promise((r) => setTimeout(r, 5));
		const b = await teacher('neu.b');
		await db.update(schema.teacher).set({ role: 'teacher' });
		const sqlText = readFileSync('drizzle/0004_roles_sharing_passwords.sql', 'utf8');
		const update = sqlText.split('--> statement-breakpoint').at(-1)!.trim();
		await db.execute(sql.raw(update));
		const roles = Object.fromEntries((await listTeachers(db)).map((t) => [t.id, t.role]));
		expect(roles[a]).toBe('admin');
		expect(roles[b]).toBe('teacher');
	});

	it('the owner can look up the password, nobody else; old children have none', async () => {
		const { admin, other, kid } = await setup();
		expect(await revealStudentPassword(db, PW_SECRET, admin, kid)).toBe('sonne12');
		await expect(revealStudentPassword(db, PW_SECRET, other, kid)).rejects.toBeInstanceOf(
			ValidationError
		);
		await shareStudent(db, admin, kid, other);
		await expect(revealStudentPassword(db, PW_SECRET, other, kid)).rejects.toBeInstanceOf(
			ValidationError
		);
		// wrong key: no readable password, but no crash either
		expect(await revealStudentPassword(db, 'anderer'.repeat(6), admin, kid)).toBeNull();

		await resetStudentPassword(db, admin, kid, 'mond99', PW_SECRET);
		expect(await revealStudentPassword(db, PW_SECRET, admin, kid)).toBe('mond99');
		expect(await login(db, kv, { username: 'mia', password: 'mond99', ip: '1' })).toMatchObject({
			ok: true
		});

		const old = await createStudent(db, admin, {
			firstName: 'Tom',
			username: 'tom',
			password: 'abcd'
		});
		expect(await revealStudentPassword(db, PW_SECRET, admin, old)).toBeNull();
		const [row] = await db.select().from(schema.student).where(eq(schema.student.id, kid));
		expect(row.passwordEnc).not.toContain('mond99');
	});

	it('a shared child is visible, assignable and evaluable, but not manageable', async () => {
		const { admin, other, kid } = await setup();
		expect(await getStudent(db, other, kid)).toBeNull();
		expect(await listStudents(db, other)).toHaveLength(0);

		await shareStudent(db, admin, kid, other);
		expect(await studentAccess(db, other, kid)).toBe('shared');
		expect(await studentAccess(db, admin, kid)).toBe('owner');
		expect((await getStudent(db, other, kid))?.access).toBe('shared');
		expect(await listStudents(db, other)).toMatchObject([{ id: kid, owned: false }]);
		expect(await listShares(db, kid)).toHaveLength(1);

		// assigns an own set
		const ids = await createTasks(db, other, [
			{ content: { format: 'arithmetic', expr: { a: 3, op: '+', b: 4, gap: 'result' }, answer: 7 } }
		]);
		const setId = await createSet(db, other, { name: 'Plus', taskIds: ids });
		await assign(db, other, { setId, studentIds: [kid] });
		expect((await activeAssignmentsForChild(db, kid)).map((a) => a.setName)).toEqual(['Plus']);
		const races = await racesForStudent(db, other, kid);
		expect(races[0].assignments[0].editable).toBe(true);

		// evaluates
		expect((await overview(db, other, ALL)).map((o) => o.id)).toEqual([kid]);
		expect(await studentReport(db, other, kid, ALL)).toMatchObject({ tasks: 0 });

		// but cannot manage
		await expect(requireOwner(db, other, kid)).rejects.toBeInstanceOf(ValidationError);
		await expect(
			updateStudent(db, other, kid, { firstName: 'X', username: 'mia' })
		).rejects.toBeInstanceOf(ValidationError);
		await expect(resetStudentPassword(db, other, kid, 'neu123')).rejects.toBeInstanceOf(
			ValidationError
		);
		expect(await deleteStudent(db, other, kid)).toBe(false);
		await expect(shareStudent(db, other, kid, admin)).rejects.toBeInstanceOf(ValidationError);

		// the guest may only reset the progress of own sets
		const adminSet = await createSet(db, admin, { name: 'Vom Admin' });
		await assign(db, admin, { setId: adminSet, studentIds: [kid] });
		await expect(resetProgress(db, kv, other, kid, adminSet)).rejects.toBeInstanceOf(
			ValidationError
		);
		await resetProgress(db, kv, other, kid, setId);
		await resetProgress(db, kv, admin, kid, adminSet);

		// unshare
		await unshareStudent(db, admin, kid, other);
		expect(await getStudent(db, other, kid)).toBeNull();
		await expect(assign(db, other, { setId, studentIds: [kid] })).rejects.toBeInstanceOf(
			ValidationError
		);
	});

	it('admin creates, resets and deactivates accounts', async () => {
		const { admin, other } = await setup();
		const created = await createTeacherByAdmin(db, admin, {
			username: 'neu.c',
			displayName: 'Herr Neu'
		});
		expect(created.password.length).toBeGreaterThanOrEqual(10);
		expect(
			await login(db, kv, { username: 'neu.c', password: created.password, ip: '9' })
		).toMatchObject({ ok: true, role: 'teacher' });

		const fresh = await resetTeacherPassword(db, kv, admin, created.id);
		expect(
			await login(db, kv, { username: 'neu.c', password: created.password, ip: '9' })
		).toMatchObject({ ok: false });
		expect(await login(db, kv, { username: 'neu.c', password: fresh, ip: '9' })).toMatchObject({
			ok: true
		});

		// deactivated accounts cannot log in, their sessions end
		const token = await createSession(kv, 'teacher', created.id);
		await setActive(db, kv, admin, created.id, false);
		expect(await validateSession(kv, token)).toBeNull();
		expect(await login(db, kv, { username: 'neu.c', password: fresh, ip: '9' })).toMatchObject({
			ok: false
		});
		await setActive(db, kv, admin, created.id, true);
		expect(await login(db, kv, { username: 'neu.c', password: fresh, ip: '9' })).toMatchObject({
			ok: true
		});

		// there is always an admin
		await expect(setRole(db, admin, admin, 'teacher')).rejects.toBeInstanceOf(ValidationError);
		await expect(setActive(db, kv, admin, admin, false)).rejects.toBeInstanceOf(ValidationError);
		await setRole(db, admin, other, 'admin');
		await setRole(db, admin, admin, 'teacher');
		expect((await listTeachers(db)).filter((t) => t.role === 'admin').map((t) => t.id)).toEqual([
			other
		]);
	});

	it('moves the children of one teacher to another', async () => {
		const { admin, other, kid } = await setup();
		await shareStudent(db, admin, kid, other);
		expect(await transferStudents(db, admin, admin, other)).toBe(1);
		expect(await studentAccess(db, other, kid)).toBe('owner');
		expect(await studentAccess(db, admin, kid)).toBeNull();
		expect(await listShares(db, kid)).toHaveLength(0);
		await expect(transferStudents(db, admin, other, other)).rejects.toBeInstanceOf(ValidationError);
	});
});

describe('time per input, timing exclusion and target time suggestions', () => {
	async function fixture() {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const drafts = generateMultiplicationRow({ row: 5, from: 1, to: 3 });
		const ids = await createTasks(
			db,
			t,
			drafts.map((d) => ({ content: d.content, tags: d.tags, origin: d.origin }))
		);
		const setId = await createSet(db, t, { name: '5er-Reihe', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s] });
		const [a] = await activeAssignmentsForChild(db, s);
		return { t, s, a, setId };
	}

	it('measures the median per confirmed input and skips aborted runs', async () => {
		const { t, s, a } = await fixture();
		const T = Date.now();
		// finished run with inputs of 1000, 2000 and 3000 ms
		let p: RunPayload = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		const times = [1000, 2000, 3000];
		let n = 0;
		while (p.view.status === 'running') {
			const value = String(eval(exprText(p).replace('·', '*').replace('=', '')));
			p = await act(
				db,
				kv,
				s,
				p.runId,
				{ type: 'answer', key: p.view.current!.key, value, ms: times[n++] ?? 1000 },
				T + 1000 * (n + 1)
			);
		}
		expect(p.view.status).toBe('finished');
		expect((await typicalInputMs(db, t, [s])).get(s)).toBe(2000);
		expect((await studentReport(db, t, s, ALL)).medianMs).toBe(2000);

		// an aborted run with a slow input does not count
		let q = await startOrResumeRun(db, kv, s, a.id, 'normal', T + 100_000);
		q = await act(
			db,
			kv,
			s,
			q.runId,
			{
				type: 'answer',
				key: q.view.current!.key,
				value: String(eval(exprText(q).replace('·', '*').replace('=', ''))),
				ms: 90_000
			},
			T + 101_000
		);
		q = await act(db, kv, s, q.runId, { type: 'abort' }, T + 102_000);
		expect(q.view.status).toBe('aborted');
		expect((await typicalInputMs(db, t, [s])).get(s)).toBe(2000);

		// an engine failure in "Fehlerfrei" does count (flawless run: 4000 ms then wrong)
		let f: RunPayload = await startOrResumeRun(db, kv, s, a.id, 'flawless', T + 200_000);
		f = await act(
			db,
			kv,
			s,
			f.runId,
			{
				type: 'answer',
				key: f.view.current!.key,
				value: String(eval(exprText(f).replace('·', '*').replace('=', ''))),
				ms: 4000
			},
			T + 201_000
		);
		f = await act(
			db,
			kv,
			s,
			f.runId,
			{ type: 'answer', key: f.view.current!.key, value: '999', ms: 1000 },
			T + 202_000
		);
		expect(f.view.status).toBe('failed');
		expect((await typicalInputMs(db, t, [s])).get(s)).toBe(2500); // median of 1000,2000,3000,4000

		// taking the run out of the evaluation restores the value
		await setRunTimingExcluded(db, t, f.runId, true);
		expect((await typicalInputMs(db, t, [s])).get(s)).toBe(2000);
		const report = await studentReport(db, t, s, ALL);
		expect(report.medianMs).toBe(2000);
		expect(report.runs.find((r) => r.id === f.runId)).toMatchObject({
			status: 'failed',
			excludedFromTiming: true,
			timingEligible: true
		});
		await setRunTimingExcluded(db, t, f.runId, false);
		expect((await typicalInputMs(db, t, [s])).get(s)).toBe(2500);
	});

	it('suggests target times from the typical time per input', async () => {
		const { t, s, a, setId } = await fixture();
		const T = Date.now();
		let p: RunPayload = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		let n = 0;
		while (p.view.status === 'running') {
			const value = String(eval(exprText(p).replace('·', '*').replace('=', '')));
			p = await act(
				db,
				kv,
				s,
				p.runId,
				{ type: 'answer', key: p.view.current!.key, value, ms: 2000 },
				T + 1000 * ++n
			);
		}
		// 3 tasks, 3 inputs, 2000 ms per input → ceil(2000*3*2/1000) = 12 → above the minimum of 10 s
		const other = await createStudent(db, t, {
			firstName: 'Tom',
			username: 'tom',
			password: 'abcd'
		});
		const each = await suggestTargets(db, t, setId, [s, other], 'each');
		expect(each[s]).toBe(12);
		expect(each[other]).toBe(suggestTargetSeconds(null, 3, 3)); // no data: 30 s
		const same = await suggestTargets(db, t, setId, [s, other], 'same');
		expect(same[s]).toBe(same[other]);
		expect(same[s]).toBe(12); // average of 2000 ms and no data = 2000 ms
	});

	it('protects the timing exclusion against other teachers', async () => {
		const { s, a } = await fixture();
		const T = Date.now();
		const p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		await act(db, kv, s, p.runId, { type: 'abort' }, T + 1000);
		const other = await teacher('andere');
		await expect(setRunTimingExcluded(db, other, p.runId, true)).rejects.toBeInstanceOf(
			ValidationError
		);
		const [row] = await db.select().from(schema.run).where(eq(schema.run.id, p.runId));
		expect(row.excludedFromTiming).toBe(false);
	});
});

describe('evaluation period preference', () => {
	it('survives updates of other preference keys', async () => {
		const t = await teacher();
		await updatePreferences(db, t, {
			evaluationPeriod: { kind: 'range', from: '2026-11-01', to: 'today' }
		});
		await updatePreferences(db, t, { headingOrder: [] });
		expect(await getPreferences(db, t)).toMatchObject({
			evaluationPeriod: { kind: 'range', from: '2026-11-01', to: 'today' }
		});
		await updatePreferences(db, t, { evaluationPeriod: { kind: 'last7' } });
		expect((await getPreferences(db, t)).evaluationPeriod).toEqual({ kind: 'last7' });
	});
});

describe('assignment overview', () => {
	it('bundles runs per child, set and race mode', async () => {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const drafts = generateMultiplicationRow({ row: 5, from: 1, to: 3 });
		const ids = await createTasks(
			db,
			t,
			drafts.map((d) => ({ content: d.content, tags: d.tags, origin: d.origin }))
		);
		const setId = await createSet(db, t, { name: '5er-Reihe', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();

		// one finished normal run, one flawless run that ends with an engine failure
		let p: RunPayload = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		while (p.view.status === 'running') {
			const value = String(eval(exprText(p).replace('·', '*').replace('=', '')));
			p = await act(
				db,
				kv,
				s,
				p.runId,
				{ type: 'answer', key: p.view.current!.key, value, ms: 500 },
				T + 1000
			);
		}
		let f = await startOrResumeRun(db, kv, s, a.id, 'flawless', T + 100_000);
		f = await act(
			db,
			kv,
			s,
			f.runId,
			{ type: 'answer', key: f.view.current!.key, value: '999', ms: 500 },
			T + 101_000
		);
		expect(f.view.status).toBe('failed');

		const rows = await assignmentOverview(db, t);
		expect(rows[s]).toHaveLength(1);
		const row = rows[s][0];
		expect(row).toMatchObject({
			setId,
			setName: '5er-Reihe',
			setEditable: true,
			archived: false
		});
		expect(row.byMode.normal).toMatchObject({ runs: 1, bestStars: 3 });
		expect(row.byMode.flawless).toMatchObject({ runs: 1, bestStars: 0 });
		expect(row.total.runs).toBe(2);
		expect(row.lastRunAt).not.toBeNull();

		// another teacher sees nothing
		const other = await teacher('andere');
		expect(await assignmentOverview(db, other)).toEqual({});
	});
});

describe('assign with per-child target times', () => {
	it('stores the target time per child and validates it for "Gegen die Zeit"', async () => {
		const t = await teacher();
		const a = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const b = await createStudent(db, t, {
			firstName: 'Tom',
			username: 'tom',
			password: 'abcd'
		});
		const ids = await createTasks(db, t, [
			{ content: { format: 'arithmetic', expr: { a: 3, op: '+', b: 4, gap: 'result' }, answer: 7 } }
		]);
		const setId = await createSet(db, t, { name: 'Plus', taskIds: ids });
		await assign(db, t, {
			setId,
			studentIds: [a, b],
			modes: ['normal', 'time'],
			targetTimes: { [a]: 40, [b]: 55 }
		});
		const rows = await db
			.select()
			.from(schema.assignment)
			.where(eq(schema.assignment.setId, setId));
		const byStudent = new Map(rows.map((r) => [r.studentId, r]));
		expect((byStudent.get(a)!.settings as { targetTime: number }).targetTime).toBe(40);
		expect((byStudent.get(b)!.settings as { targetTime: number }).targetTime).toBe(55);
		// one child without a target time is not allowed with "time"
		await expect(
			assign(db, t, {
				setId,
				studentIds: [a, b],
				modes: ['time'],
				targetTimes: { [a]: 40, [b]: 0 }
			})
		).rejects.toBeInstanceOf(ValidationError);
	});
});

describe('quick assignment of several sets', () => {
	it('assigns every set to every child with all modes and a suggested target time', async () => {
		const t = await teacher();
		const a = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const b = await createStudent(db, t, {
			firstName: 'Tom',
			username: 'tom',
			password: 'abcd'
		});
		const ids = await createTasks(db, t, [
			{ content: { format: 'arithmetic', expr: { a: 3, op: '+', b: 4, gap: 'result' }, answer: 7 } }
		]);
		const set1 = await createSet(db, t, { name: 'Plus', taskIds: ids });
		const set2 = await createSet(db, t, { name: 'Minus', taskIds: ids });

		// Mia has measured times (2000 ms per input), Tom has none
		await assign(db, t, { setId: set1, studentIds: [a] });
		const [asg] = await activeAssignmentsForChild(db, a);
		const T = Date.now();
		let p: RunPayload = await startOrResumeRun(db, kv, a, asg.id, 'normal', T);
		while (p.view.status === 'running') {
			const value = String(eval(exprText(p).replace('·', '*').replace('=', '')));
			p = await act(
				db,
				kv,
				a,
				p.runId,
				{ type: 'answer', key: p.view.current!.key, value, ms: 2000 },
				T + 1000
			);
		}

		// the quick-assign action logic: suggestTargets + assign for each set
		for (const setId of [set1, set2]) {
			const targetTimes = await suggestTargets(db, t, setId, [a, b], 'each');
			expect(targetTimes[a]).toBeGreaterThan(0);
			expect(targetTimes[b]).toBeGreaterThan(0);
			await assign(db, t, { setId, studentIds: [a, b], modes: [...RUN_MODES], targetTimes });
		}
		const assignments = await db.select().from(schema.assignment);
		expect(assignments).toHaveLength(1 + 4);
		for (const r of assignments.slice(1)) {
			expect(cleanModes(r.modes)).toEqual(['normal', 'flawless', 'record', 'time']);
			expect((r.settings as { targetTime: number }).targetTime).toBeGreaterThan(0);
		}
		// Mia's suggestion is based on her own time, Tom's on the default (no data)
		const mia = assignments.filter((r) => r.studentId === a && r.setId === set2);
		const tom = assignments.filter((r) => r.studentId === b && r.setId === set2);
		expect((mia[0].settings as { targetTime: number }).targetTime).toBe(10); // ceil(2000*1*2/1000)=4 → min 10
		expect((tom[0].settings as { targetTime: number }).targetTime).toBe(30); // default: 12 s per task
	});
});

describe('game scenarios', () => {
	async function fixture(
		input: { scenarios?: AssignScenario[]; modes?: RunMode[]; tasks?: number } = {}
	) {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const ids = await createTasks(
			db,
			t,
			generateMultiplicationRow({ row: 5, from: 1, to: input.tasks ?? 2 }).map((d) => ({
				content: d.content,
				tags: d.tags,
				origin: d.origin
			}))
		);
		const setId = await createSet(db, t, { name: '5er-Reihe', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s], scenarios: input.scenarios, modes: input.modes });
		return { t, s, setId };
	}

	const solve = (s: string, p: RunPayload, now: number, wrong = false) => {
		const c = p.view.current!;
		const value = wrong ? '999' : String(eval(exprText(p).replace('·', '*').replace('=', '')));
		return act(db, kv, s, p.runId, { type: 'answer', key: c.key, value, ms: 500 }, now);
	};

	/** The fork the avatar waits at, or null. */
	const fork = (p: RunPayload) => {
		if (!p.maze || p.view.status !== 'running') return null;
		const way = walk(buildMaze(p.maze.seed, p.maze.world, p.view.uniqueTasks), p.maze.choices, 0);
		return way.openFork !== null && p.view.done >= way.stops.length ? way.openFork : null;
	};

	/** Plays a run to the end; in the labyrinth it always takes `branch`. */
	async function play(
		s: string,
		assignmentId: string,
		mode: RunMode,
		scenario: GameScenario,
		T: number,
		branch: Branch = 0
	) {
		let p = await startOrResumeRun(db, kv, s, assignmentId, mode, T, { scenario });
		let n = 0;
		while (p.view.status === 'running') {
			const f = fork(p);
			p =
				f === null
					? await solve(s, p, T + 1000 * ++n)
					: await act(db, kv, s, p.runId, { type: 'choose', fork: f, branch }, T + 1000 * ++n);
		}
		return p;
	}

	it('one assignment per game and one card per set and game', async () => {
		const { s } = await fixture({ scenarios: ['race', 'rocket', 'maze', 'choice'] });
		const active = await activeAssignmentsForChild(db, s);
		expect(active.map((a) => a.scenario).sort()).toEqual(['choice', 'maze', 'race', 'rocket']);
		const cards = groupRaces(active);
		expect(cards).toHaveLength(4);
		const maze = cards.find((c) => c.scenario === 'maze')!;
		expect(maze.variants.map((v) => v.mode)).toEqual(['normal', 'flawless']);
		const race = cards.find((c) => c.scenario === 'race')!;
		expect(race.variants.map((v) => v.mode)).toEqual(['normal', 'flawless', 'record']);
		const choice = cards.find((c) => c.scenario === 'choice')!;
		expect(choice.variants).toEqual([]);
		expect(choice.games.map((g) => g.scenario)).toEqual(['race', 'rocket', 'maze']);
		expect(choice.games[2].variants.map((v) => v.mode)).toEqual(['normal', 'flawless']);
		expect(choice.games[1].variants.every((v) => v.scenario === 'rocket')).toBe(true);
	});

	it('the labyrinth only has "Normal" and "Fehlerfrei"', async () => {
		const { t, s, setId } = await fixture({ scenarios: ['maze'] });
		await expect(
			assign(db, t, {
				setId,
				studentIds: [s],
				scenarios: ['maze'],
				modes: ['time'],
				settings: { targetTime: 60 }
			})
		).rejects.toBeInstanceOf(ValidationError);
		const [a] = await activeAssignmentsForChild(db, s);
		expect(a.modes).toEqual(['normal', 'flawless']);
		await expect(startOrResumeRun(db, kv, s, a.id, 'record', Date.now())).rejects.toBeInstanceOf(
			ValidationError
		);
		await expect(
			updateAssignment(db, t, a.id, { modes: ['time'], settings: { targetTime: 60 } })
		).rejects.toBeInstanceOf(ValidationError);
	});

	it('"Kind wählt das Spiel": the game is chosen when starting and stored with the run', async () => {
		const { s } = await fixture({ scenarios: ['choice'] });
		const [a] = await activeAssignmentsForChild(db, s);
		await expect(startOrResumeRun(db, kv, s, a.id, 'normal', Date.now())).rejects.toBeInstanceOf(
			ValidationError
		);
		const p = await play(s, a.id, 'normal', 'rocket', Date.now());
		expect(p.scenario).toBe('rocket');
		expect(p.view.status).toBe('finished');
		const [row] = await db.select().from(schema.run).where(eq(schema.run.id, p.runId));
		expect(row.scenario).toBe('rocket');
		const [card] = groupRaces(await activeAssignmentsForChild(db, s));
		const stars = (g: GameScenario) =>
			card.games.find((x) => x.scenario === g)!.variants.find((v) => v.mode === 'normal')!.stars;
		expect(stars('rocket')).toBe(3);
		expect(stars('race')).toBe(0);
	});

	it('an assigned game cannot be played as another game', async () => {
		const { s } = await fixture({ scenarios: ['rocket'] });
		const [a] = await activeAssignmentsForChild(db, s);
		await expect(
			startOrResumeRun(db, kv, s, a.id, 'normal', Date.now(), { scenario: 'race' })
		).rejects.toBeInstanceOf(ValidationError);
	});

	it('the best time counts per game', async () => {
		const { s } = await fixture({ scenarios: ['race', 'rocket'] });
		const active = await activeAssignmentsForChild(db, s);
		const race = active.find((a) => a.scenario === 'race')!;
		const rocket = active.find((a) => a.scenario === 'rocket')!;
		const T = Date.now();
		await play(s, race.id, 'flawless', 'race', T);
		const after = await activeAssignmentsForChild(db, s);
		expect(after.find((a) => a.scenario === 'race')!.best).not.toBeNull();
		expect(after.find((a) => a.scenario === 'rocket')!.best).toBeNull();
		await expect(
			startOrResumeRun(db, kv, s, rocket.id, 'record', T + 100_000)
		).rejects.toBeInstanceOf(ValidationError);
	});

	it('rocket: a photo for every launch, at most one new species per set', async () => {
		const { s, setId } = await fixture({ scenarios: ['rocket'] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		const first = await play(s, a.id, 'normal', 'rocket', T);
		expect(first.award).toMatchObject({ kind: 'bronze', meta: { isNew: true } });
		expect(first.award!.meta.species).toMatch(/^a\d\d$/);
		const second = await play(s, a.id, 'flawless', 'rocket', T + 100_000);
		expect(second.award).toMatchObject({ kind: 'silver', meta: { isNew: false } });
		const third = await play(s, a.id, 'record', 'rocket', T + 200_000);
		expect(third.award?.kind).toBe('record');
		const list = await listTrophies(db, s);
		expect(list.map((x) => [x.scenario, x.setId])).toEqual([
			['rocket', setId],
			['rocket', setId],
			['rocket', setId]
		]);
		expect(await alienAlbum(db, s)).toMatchObject({ available: 20, seen: 1, max: 30 });
	});

	it('rocket: when the cloud comes first there is no launch and no photo', async () => {
		const { t, s } = await fixture({ scenarios: ['rocket'] });
		const [a0] = await activeAssignmentsForChild(db, s);
		await updateAssignment(db, t, a0.id, {
			modes: ['normal', 'time'],
			settings: { targetTime: 30 }
		});
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		const p = await startOrResumeRun(db, kv, s, a.id, 'time', T);
		const late = await act(db, kv, s, p.runId, { type: 'tick' }, T + 31_000);
		expect(late.view.status).toBe('timeUp');
		expect(late.award).toBeNull();
		expect(await listTrophies(db, s)).toHaveLength(0);
	});

	it('the teacher unlocks 10 more species only when all are found', async () => {
		const { t, s } = await fixture({ scenarios: ['rocket'] });
		await expect(unlockAliens(db, t, s)).rejects.toBeInstanceOf(ValidationError);
		const T = Date.now();
		await db.insert(schema.trophy).values(
			ALIENS.slice(0, 20).map((x, i) => ({
				studentId: s,
				kind: 'bronze' as const,
				mode: 'normal' as const,
				scenario: 'rocket' as const,
				setName: 'Erfunden',
				meta: { species: x.id, pose: 'wave', isNew: true },
				earnedAt: new Date(T + i)
			}))
		);
		await unlockAliens(db, t, s);
		expect(await alienAlbum(db, s)).toMatchObject({ available: 30, seen: 20 });
		await expect(unlockAliens(db, t, s)).rejects.toBeInstanceOf(ValidationError);
	});

	it('labyrinth: ways, extra tasks, repeats and the same labyrinth for the set', async () => {
		const { t, s } = await fixture({ scenarios: ['maze'], tasks: 3 });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		let p: RunPayload & { feedback?: Feedback } = await startOrResumeRun(
			db,
			kv,
			s,
			a.id,
			'normal',
			T
		);
		expect(p.maze).toMatchObject({ world: 0, choices: [] });
		const layout = buildMaze(p.maze!.seed, p.maze!.world, p.view.uniqueTasks);
		const long = (f: number): Branch => (layout.forks[f].short === 0 ? 1 : 0);
		let n = 0;
		while (fork(p) === null) p = await solve(s, p, T + 1000 * ++n);
		expect(fork(p)).toBe(0);
		// no task before the way is chosen
		const ignored = await solve(s, p, T + 1000 * ++n);
		expect(ignored.feedback.outcome).toBe('ignored');
		expect(ignored.view.done).toBe(p.view.done);
		// the longer way: one task more
		p = await act(db, kv, s, p.runId, { type: 'choose', fork: 0, branch: long(0) }, T + 1000 * ++n);
		expect(p.feedback!.outcome).toBe('chosen');
		expect(p.view).toMatchObject({ bonus: 1, total: 4 });
		// choosing again at the same fork does nothing
		const again = await act(
			db,
			kv,
			s,
			p.runId,
			{ type: 'choose', fork: 0, branch: 0 },
			T + 1000 * ++n
		);
		expect(again.view.bonus).toBe(1);
		expect(again.maze!.choices).toEqual([long(0)]);
		// a mistake: the task comes again (one obstacle in front of the exit)
		p = await solve(s, again, T + 1000 * ++n, true);
		expect(p.feedback!.outcome).toBe('wrong');
		p = await solve(s, p, T + 1000 * ++n);
		expect(p.view.total).toBe(5);
		// from here on always the short way: no more extra tasks
		while (p.view.status === 'running') {
			const f = fork(p);
			p =
				f === null
					? await solve(s, p, T + 1000 * ++n)
					: await act(
							db,
							kv,
							s,
							p.runId,
							{ type: 'choose', fork: f, branch: layout.forks[f].short },
							T + 1000 * ++n
						);
		}
		expect(p.view).toMatchObject({ status: 'finished', done: 5 });
		expect(p.award).toMatchObject({
			kind: 'bronze',
			meta: { seed: layout.seed, world: 0, n: 3 }
		});
		expect(p.award!.meta.choices).toHaveLength(3);

		// the same labyrinth again, also in another mode
		const next = await startOrResumeRun(db, kv, s, a.id, 'flawless', T + 500_000);
		expect(next.maze).toMatchObject({ seed: layout.seed, world: 0, choices: [] });

		// a new set gets a new labyrinth in the next world
		const ids2 = await createTasks(
			db,
			t,
			generateMultiplicationRow({ row: 2, from: 1, to: 2 }).map((d) => ({
				content: d.content,
				tags: d.tags,
				origin: d.origin
			}))
		);
		const set2 = await createSet(db, t, { name: '2er-Reihe', taskIds: ids2 });
		await assign(db, t, { setId: set2, studentIds: [s], scenarios: ['maze'] });
		const b = (await activeAssignmentsForChild(db, s)).find((x) => x.setId === set2)!;
		const other = await startOrResumeRun(db, kv, s, b.id, 'normal', T + 600_000);
		expect(other.maze!.world).toBe(1);
	});

	it('labyrinth: when a world comes again, the short way changes at two forks or more', async () => {
		const { t, s } = await fixture({ scenarios: ['maze'] });
		const sets: string[] = [];
		for (let i = 0; i <= MAZE_WORLDS.length; i++) {
			const ids = await createTasks(
				db,
				t,
				generateMultiplicationRow({ row: 3, from: 1, to: 2 }).map((d) => ({
					content: d.content,
					tags: d.tags,
					origin: d.origin
				}))
			);
			sets.push(await createSet(db, t, { name: `Set ${i}`, taskIds: ids }));
		}
		const mazes: { seed: number; world: number }[] = [];
		for (const setId of sets) mazes.push(await mazeFor(db, s, setId));
		expect(mazes.map((m) => m.world)).toEqual([0, 1, 2, 3, 4, 0]);
		const before = shortSides(mazes[0].seed);
		const changed = shortSides(mazes[5].seed).filter((b, k) => b !== before[k]).length;
		expect(changed).toBeGreaterThanOrEqual(MIN_CHANGED_FORKS);
		// the same set keeps its labyrinth
		expect(await mazeFor(db, s, sets[0])).toEqual(mazes[0]);
	});

	it('labyrinth "Fehlerfrei": a mistake ends the run (wall)', async () => {
		const { s } = await fixture({ scenarios: ['maze'] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		let p = await startOrResumeRun(db, kv, s, a.id, 'flawless', T);
		if (fork(p) !== null)
			p = await act(db, kv, s, p.runId, { type: 'choose', fork: fork(p)!, branch: 0 }, T + 1);
		p = await solve(s, p, T + 2000, true);
		expect(p.view.status).toBe('failed');
		expect(await listTrophies(db, s)).toHaveLength(0);
	});

	it('resetting the progress also ends running rocket and labyrinth runs', async () => {
		const { t, s, setId } = await fixture({ scenarios: ['rocket'] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		expect(await findResumable(kv, s, a.id, 'normal', T + 1000, 'rocket')).not.toBeNull();
		await resetProgress(db, kv, t, s, setId, new Date(T + 2000));
		expect(await findResumable(kv, s, a.id, 'normal', T + 3000, 'rocket')).toBeNull();
	});
});
