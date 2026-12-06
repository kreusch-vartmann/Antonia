import { describe, expect, it } from 'vitest';
import { DICE_PIPS, FINGER_PATTERNS, displaysFor, fitsDisplay, QUANTITY_MAX } from './quantity';
import { fieldCells } from './visuals';

describe('displaysFor', () => {
	it('offers every display up to 6', () => {
		expect(displaysFor(6)).toEqual(['fingers', 'dice', 'dots', 'dienes']);
	});
	it('drops dice above 6', () => {
		expect(displaysFor(7)).toEqual(['fingers', 'dots', 'dienes']);
	});
	it('drops fingers above 10', () => {
		expect(displaysFor(10)).toEqual(['fingers', 'dots', 'dienes']);
		expect(displaysFor(11)).toEqual(['dots', 'dienes']);
	});
	it('knows the upper limit', () => {
		expect(displaysFor(100)).toEqual(['dots', 'dienes']);
		expect(displaysFor(101)).toEqual([]);
		expect(displaysFor(0)).toEqual([]);
		expect(fitsDisplay(2.5, 'dots')).toBe(false);
		expect(QUANTITY_MAX.dice).toBe(6);
	});
});

describe('finger patterns', () => {
	it('has exactly n stretched fingers', () => {
		for (let n = 1; n <= 10; n++) {
			const p = FINGER_PATTERNS[n];
			expect(p.left.length + p.right.length).toBe(n);
			expect(new Set(p.left).size).toBe(p.left.length);
		}
	});
	it('counts from the thumb, but shows the 4 without the thumb', () => {
		expect(FINGER_PATTERNS[3].left[0]).toBe('thumb');
		expect(FINGER_PATTERNS[4].left).not.toContain('thumb');
		expect(FINGER_PATTERNS[4].left).toHaveLength(4);
	});
	it('uses one hand up to 5 and fills the left hand first', () => {
		for (let n = 1; n <= 5; n++) expect(FINGER_PATTERNS[n].right).toEqual([]);
		for (let n = 6; n <= 10; n++) expect(FINGER_PATTERNS[n].left).toHaveLength(5);
	});
});

describe('dice', () => {
	it('has n pips', () => {
		for (let n = 1; n <= 6; n++) expect(DICE_PIPS[n]).toHaveLength(n);
	});
});

describe('dot field for a quantity', () => {
	it('fills n dots', () => {
		for (const n of [1, 6, 10, 13, 20, 47, 100]) {
			expect(fieldCells(n, '+', 0).filter((c) => c.owner !== null)).toHaveLength(n);
		}
	});
});
