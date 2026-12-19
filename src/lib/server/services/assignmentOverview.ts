import { and, eq, ne, sql } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import { canSeeStudent } from './access';
import { buildStudentRows } from '#lib/domain/assignmentOverview.ts';

const { assignment, taskSet, student, run } = schema;

/**
 * All assignments of the visible children, aggregated per child, set and race mode
 * (runs that are still going do not count), bundled per child and set by
 * buildStudentRows(). Group overviews are derived from this in the domain module.
 */
export async function assignmentOverview(db: Db, teacherId: string) {
	const assignments = await db
		.select({
			studentId: assignment.studentId,
			setId: taskSet.id,
			setName: taskSet.name,
			setOwner: taskSet.teacherId,
			setArchived: taskSet.archived,
			archived: assignment.archived,
			createdAt: assignment.createdAt
		})
		.from(assignment)
		.innerJoin(taskSet, eq(taskSet.id, assignment.setId))
		.innerJoin(student, eq(student.id, assignment.studentId))
		.where(canSeeStudent(teacherId));
	const aggregates = await db
		.select({
			studentId: run.studentId,
			setId: run.setId,
			mode: run.mode,
			runs: sql<number>`count(*)::int`,
			bestStars: sql<number | null>`max(${run.stars})`,
			lastRunAt: sql<string | null>`max(${run.startedAt})`
		})
		.from(run)
		.innerJoin(student, eq(student.id, run.studentId))
		.where(and(canSeeStudent(teacherId), ne(run.status, 'running')))
		.groupBy(run.studentId, run.setId, run.mode);
	return buildStudentRows(
		teacherId,
		assignments,
		aggregates.map((g) => ({
			...g,
			bestStars: g.bestStars === null ? null : Number(g.bestStars),
			lastRunAt: g.lastRunAt ? new Date(g.lastRunAt) : null
		}))
	);
}
