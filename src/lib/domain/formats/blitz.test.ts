import { describe, expect, it } from 'vitest';
import { blitz } from './blitz';
import { getFormat } from './index';
import { rng } from '../random';
import type { BlitzContent } from './types';

const c = (n: number, display: BlitzContent['display']): BlitzContent => ({
	format: 'blitz',
	n,
	display
});

describe('blitz validate', () => {
	it('accepts fitting combinations', () => {
		expect(blitz.validate(c(6, 'dice')).ok).toBe(true);
		expect(blitz.validate(c(10, 'fingers')).ok).toBe(true);
		expect(blitz.validate(c(100, 'dots')).ok).toBe(true);
		expect(blitz.validate(c(100, 'dienes')).ok).toBe(true);
	});
	it('rejects what the display cannot show', () => {
		const r = blitz.validate(c(7, 'dice'));
		expect(r).toMatchObject({ ok: false });
		expect(blitz.validate(c(11, 'fingers')).ok).toBe(false);
		expect(blitz.validate(c(0, 'dots')).ok).toBe(false);
		expect(blitz.validate(c(101, 'dots')).ok).toBe(false);
		expect(blitz.validate({ format: 'blitz', n: 3, display: 'cards' }).ok).toBe(false);
	});
	it('is registered', () => {
		expect(getFormat('blitz')).toBe(blitz);
	});
});

describe('blitz presentation', () => {
	it('never gives away the number', () => {
		const p = blitz.present(c(6, 'fingers'));
		expect(JSON.stringify(p)).not.toMatch(/6/);
		expect(p.parts).toEqual([{ kind: 'gap', role: 'result' }]);
	});
	it('checks the answer', () => {
		expect(blitz.check(c(6, 'dice'), '6')).toBe(true);
		expect(blitz.check(c(6, 'dice'), ' 6 ')).toBe(true);
		expect(blitz.check(c(6, 'dice'), '5')).toBe(false);
		expect(blitz.check(c(6, 'dice'), 'x')).toBe(false);
		expect(blitz.solution(c(6, 'dice'))).toBe('6');
		expect(blitz.steps(c(6, 'dice'))).toBe(1);
	});
	it('offers the picture as flash and as hint', () => {
		expect(blitz.flash!(c(6, 'dice'))).toEqual({ kind: 'quantity', n: 6, display: 'dice' });
		expect(blitz.hint(c(6, 'dice'))?.visual).toEqual({ kind: 'quantity', n: 6, display: 'dice' });
	});
	it('labels', () => {
		expect(blitz.label1(c(6, 'fingers'))).toBe('Blitzblick 6 · Fingerbild');
		expect(blitz.solved(c(6, 'fingers'))).toBe('6 (Fingerbild)');
		expect(blitz.family(c(6, 'dienes'))).toBe('Blitzblick Dienes-Material');
	});
});

describe('blitz distractors', () => {
	it('stay in range, differ from the answer and from each other', () => {
		for (const [n, d] of [
			[1, 'dice'],
			[6, 'dice'],
			[3, 'fingers'],
			[10, 'fingers'],
			[47, 'dots'],
			[100, 'dienes']
		] as [number, BlitzContent['display']][]) {
			const max = d === 'dice' ? 6 : d === 'fingers' ? 10 : 100;
			const list = blitz.distractors(c(n, d), 3, rng(n));
			expect(list.length).toBeGreaterThanOrEqual(2);
			expect(new Set(list).size).toBe(list.length);
			for (const x of list) {
				expect(x).not.toBe(n);
				expect(x).toBeGreaterThanOrEqual(1);
				expect(x).toBeLessThanOrEqual(max);
			}
		}
	});
});

describe('blitz errorPattern', () => {
	it('classifies', () => {
		expect(blitz.errorPattern(c(6, 'dots'), 'x')).toBe('invalid');
		expect(blitz.errorPattern(c(6, 'dots'), '6')).toBeNull();
		expect(blitz.errorPattern(c(6, 'dots'), '7')).toBe('offByOne');
		expect(blitz.errorPattern(c(6, 'dots'), '11')).toBe('offByFive');
		expect(blitz.errorPattern(c(16, 'dots'), '6')).toBe('offByTen');
		expect(blitz.errorPattern(c(12, 'dots'), '21')).toBe('digitSwap');
		expect(blitz.errorPattern(c(6, 'dots'), '9')).toBeNull();
	});
});
