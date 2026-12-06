import { describe, expect, it } from 'vitest';
import { blitzQuantities, generateBlitz, suggestBlitzName } from './blitzWizard';
import { blitz } from './formats/blitz';

const ALL = ['fingers', 'dice', 'dots', 'dienes'];

describe('generateBlitz', () => {
	it('makes one task per quantity and fitting display', () => {
		const r = generateBlitz({ from: 1, to: 10, displays: ['fingers', 'dice', 'dots'] });
		const six = r.drafts.filter((d) => d.content.n === 6).map((d) => d.content.display);
		expect(six).toEqual(['fingers', 'dice', 'dots']);
		const seven = r.drafts.filter((d) => d.content.n === 7).map((d) => d.content.display);
		expect(seven).toEqual(['fingers', 'dots']);
		expect(r.drafts).toHaveLength(6 * 3 + 4 * 2);
		expect(r.warnings.join(' ')).toMatch(/Würfelbild geht nur bis 6/);
	});

	it('every generated task is valid', () => {
		const r = generateBlitz({ from: 1, to: 100, displays: ALL });
		expect(r.drafts.length).toBeLessThanOrEqual(100);
		for (const d of r.drafts) expect(blitz.validate(d.content).ok).toBe(true);
	});

	it('warns and drops a display that fits nothing', () => {
		const r = generateBlitz({ from: 7, to: 10, displays: ['dice', 'fingers'] });
		expect(r.drafts.every((d) => d.content.display === 'fingers')).toBe(true);
		expect(r.warnings.join(' ')).toMatch(/Würfelbild geht nur bis 6 – bei dieser Auswahl entfällt/);
	});

	it('only dice above 6 gives no tasks', () => {
		const r = generateBlitz({ from: 7, to: 10, displays: ['dice'] });
		expect(r.drafts).toEqual([]);
		expect(r.warnings.join(' ')).toMatch(/keine Aufgaben/);
	});

	it('needs a display', () => {
		const r = generateBlitz({ from: 1, to: 5, displays: [] });
		expect(r.drafts).toEqual([]);
		expect(r.warnings[0]).toMatch(/mindestens eine Darstellung/);
	});

	it('fixed numbers replace from and to', () => {
		const r = generateBlitz({ from: 1, to: 10, fixed: '9, 4 6 4', displays: ['dice', 'dots'] });
		expect(blitzQuantities({ from: 1, to: 10, fixed: '9, 4 6 4' })).toEqual([4, 6, 9]);
		expect(r.drafts.map((d) => `${d.content.n}${d.content.display}`)).toEqual([
			'4dice',
			'4dots',
			'6dice',
			'6dots',
			'9dots'
		]);
	});

	it('limits the number of tasks', () => {
		const r = generateBlitz({ from: 1, to: 100, displays: ['dots', 'dienes'] });
		expect(r.drafts).toHaveLength(100);
		expect(r.warnings.join(' ')).toMatch(/200 Aufgaben/);
	});

	it('tags and origin', () => {
		const r = generateBlitz({ from: 1, to: 10, displays: ['dice', 'fingers'] });
		expect(r.tags).toEqual(['Blitzblick', 'ZR 10', 'Finger', 'Würfel']);
		expect(r.origin).toMatchObject({ kind: 'generator', generator: 'blitz' });
	});

	it('rejects from > to', () => {
		expect(() => generateBlitz({ from: 8, to: 3, displays: ['dots'] })).toThrow();
	});
});

describe('suggestBlitzName', () => {
	it('names the range and the displays', () => {
		expect(suggestBlitzName({ from: 1, to: 10, displays: ['dice', 'fingers'] })).toBe(
			'Blitzblick bis 10 (Finger, Würfel)'
		);
		expect(suggestBlitzName({ from: 1, to: 10, displays: ALL })).toBe('Blitzblick bis 10');
		expect(suggestBlitzName({ from: 5, to: 10, displays: ['dots'] })).toBe(
			'Blitzblick 5 bis 10 (Punktfeld)'
		);
		expect(suggestBlitzName({ fixed: '4, 6, 9', displays: ['fingers'] })).toBe(
			'Blitzblick 4, 6, 9 (Finger)'
		);
	});
});
