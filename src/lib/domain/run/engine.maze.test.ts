import { describe, expect, it } from 'vitest';
import {
	addBonus,
	answer,
	createRun,
	pickTaskSettings,
	restartTaskClock,
	timeout,
	view,
	type RunState,
	type RunTaskDef
} from './engine';
import { DEFAULT_SETTINGS, type Settings } from '../settings';
import type { RunMode } from '../modes';
import { generateMultiplicationRow } from '../generators';
import { formatOf } from '../formats';

function setup(overrides: Partial<Settings> = {}, n = 3, mode?: RunMode) {
	const settings = { ...DEFAULT_SETTINGS, ...overrides };
	const tasks: RunTaskDef[] = generateMultiplicationRow({
		row: 5,
		from: 1,
		to: n
	}).map((d, i) => ({
		id: `t${i + 1}`,
		content: d.content,
		settings: pickTaskSettings(settings)
	}));
	return createRun({ tasks, settings, seed: 7, now: 0, mode });
}

const solve = (s: RunState, now: number) => {
	const { content } = s.tasks[s.current!.taskId];
	return answer(
		s,
		{
			key: view(s, now).current!.key,
			value: String(formatOf(content).expected(content)),
			ms: 100
		},
		now
	);
};

describe('labyrinth: extra tasks for a longer way', () => {
	it('addBonus lengthens the run without changing the stars', () => {
		const s = setup();
		addBonus(s, 2, 10);
		expect(view(s, 10)).toMatchObject({
			total: 5,
			uniqueTasks: 3,
			bonus: 2,
			done: 0
		});
		let n = 0;
		while (s.status === 'running') solve(s, 100 * ++n);
		expect(n).toBe(5);
		expect(view(s, 1000).result).toMatchObject({
			tasks: 3,
			firstTry: 3,
			stars: 3,
			done: 5
		});
	});

	it('addBonus does nothing for 0, after the end, and keeps repeats of mistakes working', () => {
		const s = setup({}, 2);
		addBonus(s, 0, 1);
		expect(s.total).toBe(2);
		answer(s, { key: view(s, 2).current!.key, value: '999', ms: 100 }, 2);
		solve(s, 3); // solved after a mistake: repeated once at the end
		expect(s.total).toBe(3);
		addBonus(s, 1, 4);
		expect(view(s, 4)).toMatchObject({ total: 4, bonus: 1 });
		while (s.status === 'running') solve(s, 10);
		addBonus(s, 3, 20);
		expect(s.total).toBe(4);
	});

	it('more extra tasks than tasks in the set: tasks come several times', () => {
		const s = setup({}, 1);
		addBonus(s, 3, 1);
		let n = 0;
		while (s.status === 'running') solve(s, 10 * ++n);
		expect(n).toBe(4);
	});

	it('restartTaskClock: the time for the task starts when it is shown', () => {
		const s = setup({ taskTimeLimit: 10 });
		restartTaskClock(s, 9_000);
		// 10 s after the start, but only 1 s after the task was shown: not yet a timeout
		const r = timeout(s, { key: view(s, 10_000).current!.key }, 10_000);
		expect(r.feedback.outcome).toBe('ignored');
		expect(view(s, 10_000).current!.shownElapsedMs).toBe(1_000);
	});
});
