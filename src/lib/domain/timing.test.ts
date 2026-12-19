import { describe, expect, it } from 'vitest';
import type { TaskContent } from './formats/types';
import {
	averageMs,
	countsForTiming,
	defaultTargetSeconds,
	inputCount,
	suggestTargetSeconds
} from './timing';

const plain: TaskContent = {
	format: 'arithmetic',
	expr: { a: 3, op: '+', b: 4, gap: 'result' },
	answer: 7
};
const decomposed: TaskContent = {
	format: 'arithmetic',
	expr: { a: 8, op: '+', b: 7, gap: 'result' },
	answer: 15,
	decompose: 'equation'
};
const remainder: TaskContent = {
	format: 'arithmetic',
	expr: { a: 17, op: ':', b: 5, gap: 'result' },
	answer: 3,
	withRemainder: true
};
const blitz: TaskContent = { format: 'blitz', n: 7, display: 'dots' };

describe('countsForTiming', () => {
	it('counts finished and timeUp runs, engine failure only in flawless', () => {
		expect(countsForTiming('finished', 'normal', false)).toBe(true);
		expect(countsForTiming('timeUp', 'time', false)).toBe(true);
		expect(countsForTiming('failed', 'flawless', false)).toBe(true);
		expect(countsForTiming('failed', 'record', false)).toBe(false);
		expect(countsForTiming('aborted', 'normal', false)).toBe(false);
		expect(countsForTiming('running', 'normal', false)).toBe(false);
		expect(countsForTiming('finished', 'normal', true)).toBe(false);
	});
});

describe('inputCount', () => {
	it('counts every confirmed input (each step of a decomposition)', () => {
		expect(inputCount([plain])).toBe(1);
		expect(inputCount([decomposed])).toBe(3);
		expect(inputCount([remainder])).toBe(2);
		expect(inputCount([blitz])).toBe(1);
		expect(inputCount([plain, decomposed, remainder, blitz])).toBe(7);
		expect(inputCount([])).toBe(0);
	});
});

describe('target time suggestion', () => {
	it('falls back to about 12 s per task without measurements', () => {
		expect(defaultTargetSeconds(10)).toBe(120);
		expect(defaultTargetSeconds(0)).toBe(0);
		expect(suggestTargetSeconds(null, 10, 10)).toBe(120);
		expect(suggestTargetSeconds(0, 10, 10)).toBe(120);
	});

	it('is typical time × inputs × 1.1, rounded up to whole seconds', () => {
		expect(suggestTargetSeconds(2000, 10, 10)).toBe(22);
		expect(suggestTargetSeconds(2050, 7, 7)).toBe(16);
		expect(suggestTargetSeconds(100, 1, 1)).toBe(10); // minimum
	});
});

describe('averageMs', () => {
	it('ignores null and 0', () => {
		expect(averageMs([2000, null, 4000])).toBe(3000);
		expect(averageMs([null, 0])).toBeNull();
		expect(averageMs([])).toBeNull();
	});
});
