import { describe, expect, it } from 'vitest';
import {
	answer,
	createRun,
	pickTaskSettings,
	proceed,
	show,
	timeout,
	unknown,
	view,
	type RunState,
	type RunTaskDef
} from './engine';
import { DEFAULT_SETTINGS, type Settings } from '../settings';
import type { RunMode } from '../modes';
import type { BlitzContent, TaskContent } from '../formats/types';

const FLASH = 1000;

function blitz(n: number, display: BlitzContent['display'] = 'dots'): BlitzContent {
	return { format: 'blitz', n, display };
}

function setup(
	contents: TaskContent[],
	overrides: Partial<Settings> = {},
	mode?: RunMode
): RunState {
	const settings = { ...DEFAULT_SETTINGS, flashTime: FLASH, ...overrides };
	const tasks: RunTaskDef[] = contents.map((content, i) => ({
		id: `t${i + 1}`,
		content,
		settings: pickTaskSettings(settings)
	}));
	return createRun({ tasks, settings, seed: 3, now: 0, mode });
}

const key = (s: RunState, now = 0) => view(s, now).current!.key;
const taskOf = (s: RunState) => s.current!.taskId;

/** Taps "Zeigen" at t = 0 and waits until the picture is gone. */
function look(s: RunState) {
	expect(show(s, { key: key(s) }, 0).feedback.outcome).toBe('shown');
	return FLASH + 10;
}

describe('quick recognition: show and answer', () => {
	it('waits for "Zeigen" and keeps the number out of the view', () => {
		const s = setup([blitz(6, 'fingers')]);
		const v = view(s, 0).current!;
		expect(v.flash).toMatchObject({ phase: 'ready', visual: null, flashMs: FLASH });
		expect(JSON.stringify(v)).not.toMatch(/"n":/);
		expect(v.hint).toBeNull();
		expect(v.solution).toBeNull();
		expect(v.taskTimeLimit).toBe(0);
	});

	it('shows the picture for the display time, then it is gone', () => {
		const s = setup([blitz(6, 'fingers')]);
		show(s, { key: key(s) }, 100);
		const during = view(s, 400).current!.flash!;
		expect(during.phase).toBe('flash');
		expect(during.visual).toEqual({ kind: 'quantity', n: 6, display: 'fingers' });
		expect(during.remainingMs).toBe(700);
		const after = view(s, 100 + FLASH + 1).current!.flash!;
		expect(after.phase).toBe('answer');
		expect(after.visual).toBeNull();
	});

	it('ignores answers before "Zeigen" and while the picture is visible', () => {
		const s = setup([blitz(6, 'dice')]);
		expect(answer(s, { key: key(s), value: '6', ms: 5 }, 10).feedback.outcome).toBe('ignored');
		show(s, { key: key(s) }, 100);
		expect(answer(s, { key: key(s), value: '6', ms: 5 }, 500).feedback.outcome).toBe('ignored');
		expect(unknown(s, { key: key(s) }, 500).feedback.outcome).toBe('ignored');
		expect(s.done).toBe(0);
	});

	it('shows only once', () => {
		const s = setup([blitz(6, 'dice')]);
		show(s, { key: key(s) }, 100);
		expect(show(s, { key: key(s) }, 900).feedback.outcome).toBe('ignored');
		expect(s.current!.flashedAt).toBe(100);
	});

	it('a correct answer on the first try moves the car and counts as first try', () => {
		const s = setup([blitz(6, 'dice'), blitz(3, 'fingers')]);
		const t = look(s);
		const r = answer(s, { key: key(s), value: '6', ms: 800 }, t);
		expect(r.feedback).toMatchObject({ outcome: 'correct', firstTry: true });
		expect(s.done).toBe(1);
		expect(s.firstTry).toBe(1);
		expect(r.events[0]).toMatchObject({ kind: 'answer', correct: true, given: '6' });
		expect(taskOf(s)).toBe('t2');
	});

	it('has no time limit for the answer', () => {
		const s = setup([blitz(6, 'dice')], { taskTimeLimit: 10, onTimeout: 'wrong' });
		const t = look(s);
		expect(timeout(s, { key: key(s) }, t + 60_000).feedback.outcome).toBe('ignored');
		expect(answer(s, { key: key(s), value: '6', ms: 1 }, t + 600_000).feedback.outcome).toBe(
			'correct'
		);
	});

	it('works with the choice answer format', () => {
		const s = setup([blitz(6, 'dice')], { answerFormat: 'choice' });
		const v = view(s, 0).current!;
		expect(v.presentation.choices).toContain(6);
		expect(v.presentation.choices!.every((c) => c >= 1 && c <= 6)).toBe(true);
	});
});

describe('quick recognition: mistakes and "?"', () => {
	it('a wrong answer shows the picture again without hints, until the child goes on', () => {
		const s = setup([blitz(6, 'dice'), blitz(3, 'fingers')]);
		const t = look(s);
		const r = answer(s, { key: key(s), value: '5', ms: 800 }, t);
		expect(r.feedback.outcome).toBe('wrong');
		expect(r.events[0]).toMatchObject({ correct: false, errorPattern: 'offByOne' });
		const v = view(s, t).current!;
		expect(v.flash).toMatchObject({
			phase: 'revealed',
			visual: { kind: 'quantity', n: 6, display: 'dice' }
		});
		expect(v.hint).toBeNull();
		expect(v.solution).toBeNull();
		// nothing else counts before "go on"
		expect(answer(s, { key: key(s), value: '6', ms: 1 }, t + 5).feedback.outcome).toBe('ignored');
		expect(s.done).toBe(0);
	});

	it('"go on" repeats the task later, not as the very next one', () => {
		const s = setup([blitz(6, 'dice'), blitz(3, 'fingers'), blitz(4, 'dots')]);
		const first = taskOf(s);
		const t = look(s);
		answer(s, { key: key(s), value: '1', ms: 5 }, t);
		const r = proceed(s, { key: key(s) }, t + 10);
		expect(r.events).toEqual([]);
		expect(taskOf(s)).not.toBe(first);
		expect(s.queue.at(-1)).toBe(first);
		expect(s.total).toBe(3);
		expect(view(s, t + 11).current!.flash!.phase).toBe('ready');
	});

	it('"?" counts like a mistake and is its own event', () => {
		const s = setup([blitz(6, 'dice'), blitz(3, 'fingers')]);
		const t = look(s);
		const r = unknown(s, { key: key(s) }, t);
		expect(r.events).toHaveLength(1);
		expect(r.events[0]).toMatchObject({ kind: 'unknown', correct: false, given: null });
		expect(view(s, t).current!.flash!.phase).toBe('revealed');
	});

	it('"go on" only works after a mistake', () => {
		const s = setup([blitz(6, 'dice'), blitz(3, 'fingers')]);
		const first = taskOf(s);
		expect(proceed(s, { key: key(s) }, 5).feedback.outcome).toBe('ignored');
		look(s);
		expect(proceed(s, { key: key(s) }, 2000).feedback.outcome).toBe('ignored');
		expect(taskOf(s)).toBe(first);
	});

	it('is repeated until it is solved, however often it was missed', () => {
		const s = setup([blitz(6, 'dice')]);
		for (let i = 0; i < 4; i++) {
			const k = key(s);
			show(s, { key: k }, i * 10_000);
			answer(s, { key: k, value: '2', ms: 5 }, i * 10_000 + FLASH + 1);
			expect(view(s, 0).current!.flash!.phase).toBe('revealed');
			proceed(s, { key: k }, i * 10_000 + FLASH + 2);
			// the only open task comes back at once
			expect(taskOf(s)).toBe('t1');
			expect(s.status).toBe('running');
		}
		const k = key(s);
		show(s, { key: k }, 100_000);
		const r = answer(s, { key: k, value: '6', ms: 5 }, 100_000 + FLASH + 1);
		expect(r.feedback).toMatchObject({ outcome: 'correct', firstTry: false });
		expect(s.status).toBe('finished');
		expect(s.done).toBe(1);
		expect(s.total).toBe(1);
	});

	it('does not add an extra repeat on top of "go on"', () => {
		const s = setup([blitz(6, 'dice'), blitz(3, 'fingers')], { repeatWrong: true });
		const t = look(s);
		answer(s, { key: key(s), value: '1', ms: 5 }, t);
		proceed(s, { key: key(s) }, t + 1);
		expect(s.queue).toEqual(['t1']);
		expect(s.total).toBe(2);
		const t2 = look(s);
		answer(s, { key: key(s), value: '3', ms: 5 }, t2);
		const t3 = look(s);
		answer(s, { key: key(s), value: '6', ms: 5 }, t3);
		expect(s.status).toBe('finished');
		expect(s.total).toBe(2);
	});
});

describe('quick recognition: races', () => {
	it.each(['flawless', 'record'] as RunMode[])(
		'%s: a mistake is an engine failure and the picture stays, without the number',
		(mode) => {
			const s = setup([blitz(6, 'dice')], {}, mode);
			const t = look(s);
			const r = answer(s, { key: key(s), value: '4', ms: 5 }, t);
			expect(r.feedback).toMatchObject({ outcome: 'wrong', failed: true });
			const v = view(s, t);
			expect(v.status).toBe('failed');
			expect(v.failedTask).toEqual({
				presentation: null,
				steps: 1,
				given: '4',
				solved: null,
				solution: null,
				visual: { kind: 'quantity', n: 6, display: 'dice' },
				flash: true
			});
		}
	);

	it('flawless: "?" is an engine failure, too', () => {
		const s = setup([blitz(6, 'fingers')], {}, 'flawless');
		const t = look(s);
		const r = unknown(s, { key: key(s) }, t);
		expect(r.feedback).toMatchObject({ failed: true });
		expect(view(s, t).status).toBe('failed');
		expect(view(s, t).failedTask).toMatchObject({ given: null, flash: true });
	});

	it('time race: mistakes are allowed', () => {
		const s = setup([blitz(6, 'dice'), blitz(3, 'fingers')], { targetTime: 600 }, 'time');
		const t = look(s);
		answer(s, { key: key(s), value: '4', ms: 5 }, t);
		expect(s.status).toBe('running');
		expect(view(s, t).current!.flash!.phase).toBe('revealed');
	});
});

describe('quick recognition in a mixed set', () => {
	it('calculation tasks behave as before', () => {
		const calc: TaskContent = {
			format: 'arithmetic',
			expr: { a: 2, op: '+', b: 3, gap: 'result' },
			answer: 5
		};
		const s = setup([calc, blitz(3, 'dice')], { order: 'fixed' });
		const v = view(s, 0).current!;
		expect(v.flash).toBeUndefined();
		expect(answer(s, { key: v.key, value: '4', ms: 5 }, 10).feedback.outcome).toBe('wrong');
		expect(s.current!.revealed).toBeUndefined();
		expect(answer(s, { key: v.key, value: '5', ms: 5 }, 20).feedback.outcome).toBe('correct');
		expect(view(s, 20).current!.flash!.phase).toBe('ready');
	});

	it('old stored runs without a display time use the default', () => {
		const s = setup([blitz(3, 'dice')]);
		delete (s.settings as Partial<Settings>).flashTime;
		show(s, { key: key(s) }, 0);
		expect(view(s, 100).current!.flash!.flashMs).toBe(2000);
	});
});
