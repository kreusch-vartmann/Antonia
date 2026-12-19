import { and, eq, gte, inArray, isNotNull, sql } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import { canSeeStudent } from './access';
import { ValidationError } from './accounts';
import { getSet, getSetItems } from './sets';
import { resolveSettings } from '#lib/domain/settings.ts';
import {
	TYPICAL_TIME_MONTHS,
	averageMs,
	inputCount,
	suggestTargetSeconds
} from '#lib/domain/timing.ts';

const { run, answerEvent, student } = schema;

/** SQL version of countsForTiming() (keep both in sync). */
const runCountsForTiming = sql`(${run.excludedFromTiming} = false and (${run.status} in ('finished','timeUp') or (${run.status} = 'failed' and ${run.mode} = 'flawless')))`;

/** Median time per input (ms) of each child over the last 12 months; children without data are missing. */
export async function typicalInputMs(
	db: Db,
	teacherId: string,
	studentIds: string[],
	now = new Date()
): Promise<Map<string, number>> {
	if (studentIds.length === 0) return new Map();
	const since = new Date(now);
	since.setMonth(since.getMonth() - TYPICAL_TIME_MONTHS);
	const rows = await db
		.select({
			studentId: run.studentId,
			ms: sql<number | string>`percentile_cont(0.5) within group (order by ${answerEvent.ms})`
		})
		.from(answerEvent)
		.innerJoin(run, eq(run.id, answerEvent.runId))
		.innerJoin(student, eq(student.id, run.studentId))
		.where(
			and(
				canSeeStudent(teacherId),
				inArray(run.studentId, studentIds),
				gte(run.startedAt, since),
				runCountsForTiming,
				eq(answerEvent.kind, 'answer'),
				eq(answerEvent.correct, true),
				isNotNull(answerEvent.ms)
			)
		)
		.groupBy(run.studentId);
	return new Map(rows.map((r) => [r.studentId, Math.round(Number(r.ms))]));
}

/** Takes a run out of the time evaluation (or back in). */
export async function setRunTimingExcluded(
	db: Db,
	teacherId: string,
	runId: string,
	excluded: boolean
) {
	const [r] = await db
		.select({ id: run.id })
		.from(run)
		.innerJoin(student, eq(student.id, run.studentId))
		.where(and(eq(run.id, runId), canSeeStudent(teacherId)));
	if (!r) throw new ValidationError('Rennen nicht gefunden.');
	await db.update(run).set({ excludedFromTiming: excluded }).where(eq(run.id, runId));
}

/** Inputs and tasks of one race with the set (all rounds). */
export async function setWorkload(db: Db, teacherId: string, setId: string) {
	const set = await getSet(db, teacherId, setId);
	if (!set) throw new ValidationError('Set nicht gefunden.');
	const items = await getSetItems(db, setId);
	const rounds = resolveSettings({ set: set.settings }).values.rounds;
	return {
		inputs: inputCount(items.map((i) => i.task.content)) * rounds,
		tasks: items.length * rounds
	};
}

/** Suggested target time (s) per child: own typical time ('each') or the average ('same'). */
export async function suggestTargets(
	db: Db,
	teacherId: string,
	setId: string,
	studentIds: string[],
	targetMode: 'each' | 'same'
): Promise<Record<string, number>> {
	const { inputs, tasks } = await setWorkload(db, teacherId, setId);
	const typical = await typicalInputMs(db, teacherId, studentIds);
	if (targetMode === 'same') {
		const t = suggestTargetSeconds(
			averageMs(studentIds.map((id) => typical.get(id))),
			inputs,
			tasks
		);
		return Object.fromEntries(studentIds.map((id) => [id, t]));
	}
	return Object.fromEntries(
		studentIds.map((id) => [id, suggestTargetSeconds(typical.get(id) ?? null, inputs, tasks)])
	);
}
