import type { RunMode } from './modes';

export interface RunCell {
	runs: number;
	bestStars: number | null;
}

export interface AssignmentLite {
	studentId: string;
	setId: string;
	setName: string;
	setOwner: string;
	setArchived: boolean;
	archived: boolean;
	createdAt: Date;
}

export interface RunAggregate {
	studentId: string;
	setId: string;
	mode: RunMode;
	runs: number;
	bestStars: number | null;
	lastRunAt: Date | null;
}

export interface StudentSetRow {
	setId: string;
	setName: string;
	/** The set belongs to the teacher (link to the set page). */
	setEditable: boolean;
	/** All assignments of this set to the child are finished (or the set is archived). */
	archived: boolean;
	/** Latest assignment of this set to the child. */
	assignedAt: Date;
	lastRunAt: Date | null;
	byMode: Partial<Record<RunMode, RunCell>>;
	/** All race modes together. */
	total: RunCell;
}

export interface GroupSetRow {
	setId: string;
	setName: string;
	setEditable: boolean;
	archived: boolean;
	assignedAt: Date;
	/** Per member; null = the set is not assigned to this child. */
	cells: Record<string, RunCell | null>;
}

const maxOrNull = (a: number | null, b: number | null) =>
	a === null ? b : b === null ? a : Math.max(a, b);

/** One row per child and set, newest assignment first. */
export function buildStudentRows(
	teacherId: string,
	assignments: AssignmentLite[],
	aggregates: RunAggregate[]
): Record<string, StudentSetRow[]> {
	const rows = new Map<string, StudentSetRow & { studentId: string }>();
	for (const a of assignments) {
		const key = `${a.studentId}|${a.setId}`;
		const done = a.archived || a.setArchived;
		const r = rows.get(key);
		if (!r) {
			rows.set(key, {
				studentId: a.studentId,
				setId: a.setId,
				setName: a.setName,
				setEditable: a.setOwner === teacherId,
				archived: done,
				assignedAt: a.createdAt,
				lastRunAt: null,
				byMode: {},
				total: { runs: 0, bestStars: null }
			});
		} else {
			if (a.createdAt > r.assignedAt) r.assignedAt = a.createdAt;
			if (!done) r.archived = false;
		}
	}
	for (const g of aggregates) {
		const r = rows.get(`${g.studentId}|${g.setId}`);
		if (!r) continue;
		r.byMode[g.mode] = { runs: g.runs, bestStars: g.bestStars };
		r.total = { runs: r.total.runs + g.runs, bestStars: maxOrNull(r.total.bestStars, g.bestStars) };
		if (g.lastRunAt && (!r.lastRunAt || g.lastRunAt > r.lastRunAt)) r.lastRunAt = g.lastRunAt;
	}
	const out: Record<string, StudentSetRow[]> = {};
	for (const { studentId, ...row } of rows.values()) (out[studentId] ??= []).push(row);
	for (const list of Object.values(out))
		list.sort((x, y) => y.assignedAt.getTime() - x.assignedAt.getTime());
	return out;
}

/** Sets of a group: every set assigned to at least one member, newest assignment first. */
export function groupSetRows(
	rowsByStudent: Record<string, StudentSetRow[]>,
	memberIds: string[]
): GroupSetRow[] {
	const sets = new Map<string, GroupSetRow>();
	for (const id of memberIds) {
		for (const r of rowsByStudent[id] ?? []) {
			let g = sets.get(r.setId);
			if (!g) {
				g = {
					setId: r.setId,
					setName: r.setName,
					setEditable: r.setEditable,
					archived: true,
					assignedAt: r.assignedAt,
					cells: Object.fromEntries(memberIds.map((m) => [m, null]))
				};
				sets.set(r.setId, g);
			}
			if (r.assignedAt > g.assignedAt) g.assignedAt = r.assignedAt;
			if (!r.archived) g.archived = false;
			g.cells[id] = r.total;
		}
	}
	return [...sets.values()].sort((x, y) => y.assignedAt.getTime() - x.assignedAt.getTime());
}
