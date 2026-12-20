/**
 * Tests for maze-specific engine extensions: `addBonus`, `restartTaskClock` and the `chosen`
 * outcome of `answer`.
 */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';
import { createRun, answer, addBonus, restartTaskClock, view } from '#lib/domain/run/engine.ts';
import { DEFAULT_SETTINGS } from '#lib/domain/settings.ts';
import type { RunTaskDef } from '#lib/domain/run/engine.ts';
import { generateMultiplicationRow } from '#lib/domain/generators.ts';
import { formatOf } from '#lib/domain/formats/index.js';

let serverStarted = false;
beforeAll(async () => {
	if (process.env.VITEST) serverStarted = true;
});
afterAll(async () => {
	if (serverStarted) {
		// nothing to stop
	}
});
afterEach(() => {
	// nothing to clean up
});

describe('engine: maze extras', () => {
	test('addBonus: adds tasks to the queue and updates total and bonus', () => {
		const tasks: RunTaskDef[] = generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
			id: d.content.answer.toString(),
			content: d.content,
			settings: { ...DEFAULT_SETTINGS }
		}));
		const state = createRun({ tasks, settings: DEFAULT_SETTINGS, seed: 42, now: 0 });

		// Debug: log the state
		console.log(
			'tasks.length:',
			tasks.length,
			'state.total:',
			state.total,
			'state.queue:',
			state.queue
		);
		console.log('slots:', Object.keys(state.tasks));
		console.log('rounds:', state.settings.rounds, 'tasksPerRun:', state.settings.tasksPerRun);

		const result = addBonus(state, 3, 100);

		expect(result.total).toBe(5); // state.total was 2, plus 3
		expect(result.bonus).toBe(3);
		expect(result.queue.length).toBe(4); // state.queue was 1 (advance took one), plus 3
	});

	test('addBonus: does nothing when status is not running', () => {
		const tasks: RunTaskDef[] = generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
			id: d.content.answer.toString(),
			content: d.content,
			settings: { ...DEFAULT_SETTINGS }
		}));
		const state = createRun({ tasks, settings: DEFAULT_SETTINGS, seed: 42, now: 0 });

		// finish the run first
		while (state.status === 'running' && state.current) {
			const v = view(state, 0);
			const fmt = formatOf(state.tasks[state.current.taskId].content);
			const sol = String(fmt.expected(state.tasks[state.current.taskId].content));
			const { state: s } = answer(state, { key: v.current!.key, value: sol, ms: 100 }, 100);
			Object.assign(state, s);
		}

		const result = addBonus(state, 3, 100);

		expect(result).toBe(state);
		expect(result.total).toBe(state.total);
		expect(result.bonus).toBeUndefined();
	});

	test('addBonus: does nothing when count is 0 or negative', () => {
		const tasks: RunTaskDef[] = generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
			id: d.content.answer.toString(),
			content: d.content,
			settings: { ...DEFAULT_SETTINGS }
		}));
		const state = createRun({ tasks, settings: DEFAULT_SETTINGS, seed: 42, now: 0 });

		expect(addBonus(state, 0, 100)).toBe(state);
		expect(addBonus(state, -1, 100)).toBe(state);
	});

	test('restartTaskClock: resets the shownAt time of the current task', () => {
		const tasks: RunTaskDef[] = generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
			id: d.content.answer.toString(),
			content: d.content,
			settings: { ...DEFAULT_SETTINGS }
		}));
		const state = createRun({ tasks, settings: DEFAULT_SETTINGS, seed: 42, now: 0 });

		const result = restartTaskClock(state, 100);

		expect(result.current?.shownAt).toBe(100);
	});

	test('restartTaskClock: does nothing when no current task', () => {
		const tasks: RunTaskDef[] = generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
			id: d.content.answer.toString(),
			content: d.content,
			settings: { ...DEFAULT_SETTINGS }
		}));
		const state = createRun({ tasks, settings: DEFAULT_SETTINGS, seed: 42, now: 0 });

		// finish the run first
		while (state.status === 'running' && state.current) {
			const v = view(state, 0);
			const fmt = formatOf(state.tasks[state.current.taskId].content);
			const sol = String(fmt.expected(state.tasks[state.current.taskId].content));
			const { state: s } = answer(state, { key: v.current!.key, value: sol, ms: 100 }, 100);
			Object.assign(state, s);
		}
		expect(state.status).toBe('finished');
		expect(state.current).toBeNull();

		const result = restartTaskClock(state, 100);

		expect(result.current).toBeNull();
	});

	test('restartTaskClock: does nothing when status is not running', () => {
		const tasks: RunTaskDef[] = generateMultiplicationRow({ row: 5, from: 1, to: 2 }).map((d) => ({
			id: d.content.answer.toString(),
			content: d.content,
			settings: { ...DEFAULT_SETTINGS }
		}));
		const state = createRun({ tasks, settings: DEFAULT_SETTINGS, seed: 42, now: 0 });

		// finish the run first
		while (state.status === 'running' && state.current) {
			const v = view(state, 0);
			const fmt = formatOf(state.tasks[state.current.taskId].content);
			const sol = String(fmt.expected(state.tasks[state.current.taskId].content));
			const { state: s } = answer(state, { key: v.current!.key, value: sol, ms: 100 }, 100);
			Object.assign(state, s);
		}
		expect(state.status).toBe('finished');

		const result = restartTaskClock(state, 100);

		expect(result.status).toBe('finished');
	});
});
