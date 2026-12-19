import { describe, expect, it } from 'vitest';
import {
	buildStudentRows,
	groupSetRows,
	type AssignmentLite,
	type RunAggregate
} from './assignmentOverview';

const T = 'teacher-1';

function assignment(over: Partial<AssignmentLite>): AssignmentLite {
	return {
		studentId: 'a',
		setId: 'set1',
		setName: 'Set 1',
		setOwner: T,
		setArchived: false,
		archived: false,
		createdAt: new Date('2026-12-01T08:00:00Z'),
		...over
	};
}

describe('buildStudentRows', () => {
	it('merges several assignments of one set and keeps the newest assignment date', () => {
		const rows = buildStudentRows(
			T,
			[
				assignment({ createdAt: new Date('2026-12-01T08:00:00Z') }),
				assignment({ createdAt: new Date('2026-12-17T08:00:00Z'), archived: true })
			],
			[]
		);
		expect(rows.a).toHaveLength(1);
		expect(rows.a[0].assignedAt).toEqual(new Date('2026-12-17T08:00:00Z'));
		// only archived when every assignment is finished
		expect(rows.a[0].archived).toBe(false);
		const only = buildStudentRows(T, [assignment({ archived: true })], []);
		expect(only.a[0].archived).toBe(true);
	});

	it('collects runs and best stars per race mode and in total', () => {
		const rows = buildStudentRows(T, [assignment({})], [
			{
				studentId: 'a',
				setId: 'set1',
				mode: 'normal',
				runs: 2,
				bestStars: 3,
				lastRunAt: new Date('2026-12-17T08:20:00Z')
			},
			{
				studentId: 'a',
				setId: 'set1',
				mode: 'flawless',
				runs: 1,
				bestStars: null,
				lastRunAt: new Date('2026-12-18T08:00:00Z')
			}
		] satisfies RunAggregate[]);
		const row = rows.a[0];
		expect(row.byMode.normal).toEqual({ runs: 2, bestStars: 3 });
		expect(row.byMode.flawless).toEqual({ runs: 1, bestStars: null });
		expect(row.total).toEqual({ runs: 3, bestStars: 3 });
		expect(row.lastRunAt).toEqual(new Date('2026-12-18T08:00:00Z'));
	});

	it('sorts the sets by the newest assignment first', () => {
		const rows = buildStudentRows(
			T,
			[
				assignment({
					setId: 'set1',
					setName: 'Set 1',
					createdAt: new Date('2026-12-10T08:00:00Z')
				}),
				assignment({ setId: 'set2', setName: 'Set 2', createdAt: new Date('2026-12-19T08:00:00Z') })
			],
			[]
		);
		expect(rows.a.map((r) => r.setId)).toEqual(['set2', 'set1']);
	});

	it('marks sets of other teachers as not editable', () => {
		const rows = buildStudentRows(T, [assignment({ setOwner: 'other' })], []);
		expect(rows.a[0].setEditable).toBe(false);
	});
});

describe('groupSetRows', () => {
	it('shows every set of the group with one cell per member, newest assignment first', () => {
		const a = buildStudentRows(T, [assignment({ studentId: 'a' })], []).a;
		const b = buildStudentRows(
			T,
			[
				assignment({
					studentId: 'b',
					setId: 'set2',
					setName: 'Set 2',
					createdAt: new Date('2026-12-19T08:00:00Z')
				})
			],
			[]
		).b;
		const groups = groupSetRows({ a, b }, ['a', 'b']);
		expect(groups.map((g) => g.setId)).toEqual(['set2', 'set1']);
		const set1 = groups.find((g) => g.setId === 'set1')!;
		expect(set1.cells.a).toEqual({ runs: 0, bestStars: null });
		expect(set1.cells.b).toBeNull();
	});
});
