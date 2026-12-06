import { describe, expect, it } from 'vitest';
import { generateFromWizard, suggestSetName, wizardParams } from './wizard';
import { crossesHundred, crossesTen } from './numberRange';
import { decomposition, computeResult } from './formats/arithmetic';

const exprs = (input: unknown) => generateFromWizard(input).drafts.map((d) => d.content.expr!);

describe('set wizard', () => {
	it('ZR 20 plus with ten transition: only tasks that cross the ten', () => {
		const r = generateFromWizard({ op: '+', range: 20, tenTransition: 'with', count: 10, seed: 3 });
		expect(r.drafts).toHaveLength(10);
		for (const e of r.drafts.map((d) => d.content.expr!)) {
			expect(e.op).toBe('+');
			expect(crossesTen(e.a, '+', e.b)).toBe(true);
			expect(e.a + e.b).toBeLessThanOrEqual(20);
		}
		expect(r.tags).toContain('mit Übergang');
	});

	it('fixes the second number to a list ("+6 und +7")', () => {
		const list = exprs({
			op: '+',
			range: 20,
			tenTransition: 'with',
			second: { kind: 'fixed', fixed: '6, 7' },
			count: 20,
			seed: 2
		});
		expect(list.length).toBeGreaterThan(0);
		expect(list.every((e) => e.b === 6 || e.b === 7)).toBe(true);
		expect(list.every((e) => crossesTen(e.a, '+', e.b))).toBe(true);
	});

	it('both numbers can be tens in ZR 100', () => {
		const list = exprs({
			op: '+-',
			range: 100,
			first: { kind: 'tens' },
			second: { kind: 'tens' },
			count: 12,
			seed: 5
		});
		expect(list).toHaveLength(12);
		expect(list.every((e) => e.a % 10 === 0 && e.b % 10 === 0)).toBe(true);
		expect(list.every((e) => computeResult(e.a, e.op, e.b) !== null)).toBe(true);
	});

	it('knows the hundred transition in ZR 1000', () => {
		// hundreds plus tens never cross a hundred
		const none = generateFromWizard({
			op: '+',
			range: 1000,
			first: { kind: 'hundreds' },
			second: { kind: 'tens' },
			hundredTransition: 'with',
			count: 10
		});
		expect(none.drafts).toHaveLength(0);
		expect(none.warnings.join(' ')).toContain('keine Aufgaben');
		const list = exprs({
			op: '+',
			range: 1000,
			first: { kind: 'twoDigitMixed' },
			second: { kind: 'twoDigit' },
			hundredTransition: 'with',
			count: 10,
			seed: 1
		});
		expect(list).toHaveLength(10);
		expect(list.every((e) => crossesHundred(e.a, '+', e.b))).toBe(true);
		const without = exprs({
			op: '+',
			range: 1000,
			first: { kind: 'hundreds' },
			second: { kind: 'tens' },
			hundredTransition: 'without',
			count: 5,
			seed: 1
		});
		expect(without).toHaveLength(5);
	});

	it('warns and returns what exists when there are fewer tasks than wanted, without repeats', () => {
		const r = generateFromWizard({ op: '+', range: 6, count: 50, seed: 1 });
		expect(r.warnings.join(' ')).toMatch(/nur \d+ verschiedene Aufgaben/);
		const keys = r.drafts.map((d) => JSON.stringify(d.content.expr));
		expect(new Set(keys).size).toBe(keys.length);
		expect(r.drafts.length).toBeLessThan(50);
		expect(r.drafts.every((d) => Math.max(d.content.expr!.a, d.content.expr!.b) <= 6)).toBe(true);
	});

	it('spreads the missing numbers evenly', () => {
		const list = exprs({ op: '+', range: 20, gaps: ['a', 'b', 'result'], count: 9, seed: 4 });
		const count = (g: string) => list.filter((e) => e.gap === g).length;
		expect([count('a'), count('b'), count('result')]).toEqual([3, 3, 3]);
		const drafts = generateFromWizard({ op: '-', range: 20, gaps: ['a', 'b'], count: 6, seed: 4 });
		for (const d of drafts.drafts) {
			const e = d.content.expr!;
			expect(d.content.answer).toBe(e.gap === 'a' ? e.a : e.b);
		}
	});

	it('decomposition: only tasks with a usable split get it', () => {
		const r = generateFromWizard({
			op: '+-',
			range: 20,
			tenTransition: 'with',
			decompose: 'equation',
			count: 8,
			seed: 9
		});
		expect(r.drafts.length).toBeGreaterThan(0);
		for (const d of r.drafts) {
			expect(d.content.decompose).toBe('equation');
			const e = d.content.expr!;
			expect(decomposition(e.a, e.op, e.b)).not.toBeNull();
		}
		const mixed = generateFromWizard({
			op: '+',
			range: 20,
			gaps: ['result', 'b'],
			decompose: 'boxes',
			count: 6,
			seed: 9
		});
		expect(mixed.warnings.join(' ')).toMatch(/erlegung/);
		for (const d of mixed.drafts) {
			if (d.content.expr!.gap !== 'result') expect(d.content.decompose).toBeUndefined();
		}
	});

	it('decomposition with "any" ten transition: only tasks with a transition are split', () => {
		const r = generateFromWizard({
			op: '-',
			range: 100,
			tenTransition: 'any',
			decompose: 'boxes',
			first: { kind: 'fixed', fixed: '51, 52, 53, 54, 55, 56, 57, 58, 59' },
			second: { kind: 'fixed', fixed: '6' },
			count: 9,
			seed: 3
		});
		expect(r.drafts).toHaveLength(9);
		for (const d of r.drafts) {
			const e = d.content.expr!;
			expect(d.content.decompose).toBe(crossesTen(e.a, '-', e.b) ? 'boxes' : undefined);
		}
		expect(r.drafts.some((d) => d.content.decompose)).toBe(true);
		expect(r.drafts.some((d) => !d.content.decompose)).toBe(true);
	});

	it('is repeatable with the same seed and different with another one', () => {
		const a = exprs({ op: '+', range: 100, count: 8, seed: 11 });
		const b = exprs({ op: '+', range: 100, count: 8, seed: 11 });
		const c = exprs({ op: '+', range: 100, count: 8, seed: 12 });
		expect(a).toEqual(b);
		expect(a).not.toEqual(c);
	});

	it('times tables and divisions', () => {
		const mul = generateFromWizard({ op: '*', rows: [5], factorFrom: 1, factorTo: 10, count: 10 });
		expect(mul.drafts).toHaveLength(10);
		expect(mul.drafts.every((d) => d.content.expr!.b === 5 && d.content.expr!.op === '*')).toBe(
			true
		);
		const div = exprs({ op: ':', rows: [3, 4], factorFrom: 1, factorTo: 5, count: 20 });
		expect(div).toHaveLength(10);
		expect(div.every((e) => e.a % e.b === 0)).toBe(true);
		// natural order: 1 · 5, 2 · 5, …
		expect(mul.drafts.map((d) => d.content.expr!.a)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
		const both = exprs({ op: '*:', rows: [2], count: 30 });
		expect(new Set(both.map((e) => e.op))).toEqual(new Set(['*', ':']));
	});

	it('rejects bad input', () => {
		expect(() => generateFromWizard({ range: 55 })).toThrow();
		expect(() => generateFromWizard({ gaps: [] })).toThrow();
		expect(wizardParams.safeParse({ factorFrom: 5, factorTo: 2 }).success).toBe(false);
	});

	it('suggests names', () => {
		expect(
			suggestSetName({
				op: '+',
				range: 20,
				tenTransition: 'with',
				second: { kind: 'fixed', fixed: '6, 7' }
			})
		).toBe('+6 und +7 mit ZÜ');
		expect(suggestSetName({ op: '+-', range: 20, tenTransition: 'with' })).toBe(
			'Plus und Minus bis 20 mit ZÜ'
		);
		expect(suggestSetName({ op: '-', range: 100, tenTransition: 'without' })).toBe(
			'Minus bis 100 ohne ZÜ'
		);
		expect(suggestSetName({ op: '*', rows: [5] })).toBe('Einmaleins 5er-Reihe');
		expect(suggestSetName({ op: '*', rows: [10, 2, 5] })).toBe(
			'Einmaleins 2er-, 5er- und 10er-Reihe'
		);
		expect(suggestSetName({ op: ':', rows: [3] })).toBe('Geteilt durch 3');
		expect(suggestSetName({ op: '+', range: 20, decompose: 'equation' })).toBe(
			'Plus bis 20 mit Zerlegung'
		);
	});
});

describe('wizard: division with remainder', () => {
	it('"nur mit Rest": every task has the remainder box and a real remainder', () => {
		const r = generateFromWizard({ op: ':', rows: [5], remainder: 'only', count: 10, seed: 4 });
		expect(r.drafts.length).toBeGreaterThan(0);
		for (const d of r.drafts) {
			const e = d.content.expr!;
			expect(d.content.withRemainder).toBe(true);
			expect(e.b).toBe(5);
			expect(e.a % 5).not.toBe(0);
			expect(d.content.answer).toBe(Math.floor(e.a / 5));
		}
		expect(r.tags).toContain('mit Rest');
		expect(suggestSetName({ op: ':', rows: [5], remainder: 'only' })).toBe(
			'Geteilt durch 5 mit Rest'
		);
	});

	it('"mit und ohne Rest": both kinds, all with the remainder box', () => {
		const r = generateFromWizard({ op: ':', rows: [4], remainder: 'mixed', count: 12, seed: 6 });
		const list = r.drafts.map((d) => d.content);
		expect(list.every((c) => c.withRemainder)).toBe(true);
		expect(list.some((c) => c.expr!.a % 4 === 0)).toBe(true);
		expect(list.some((c) => c.expr!.a % 4 !== 0)).toBe(true);
	});

	it('without remainder nothing changes', () => {
		const r = generateFromWizard({ op: ':', rows: [5], count: 5, seed: 1 });
		expect(r.drafts.every((d) => !d.content.withRemainder && d.content.expr!.a % 5 === 0)).toBe(
			true
		);
	});

	it('warns when a gap other than the result is wanted', () => {
		const r = generateFromWizard({ op: ':', rows: [5], remainder: 'only', gaps: ['a'], count: 3 });
		expect(r.warnings.join(' ')).toContain('mit Rest');
		expect(r.drafts.every((d) => d.content.expr!.gap === 'result')).toBe(true);
	});
});

describe('wizard: constraints for the result', () => {
	it('complete to a fixed number (ZR 10, 6 + _ = 10)', () => {
		const r = generateFromWizard({
			op: '+',
			range: 10,
			gaps: ['b'],
			result: { kind: 'fixed', fixed: '10' },
			count: 20,
			seed: 4
		});
		const list = r.drafts.map((d) => d.content.expr!);
		expect(list.length).toBe(9);
		for (const e of list) {
			expect(e.gap).toBe('b');
			expect(e.a + e.b).toBe(10);
		}
		expect(r.tags).toContain('Ergänzen');
		expect(r.warnings.join(' ')).toContain('nur 9');
	});

	it('complete to the next ten with plus', () => {
		const list = exprs({
			op: '+',
			range: 100,
			gaps: ['b'],
			result: { kind: 'nextTen' },
			count: 20,
			seed: 1
		});
		expect(list.length).toBe(20);
		for (const e of list) {
			expect(e.a % 10).not.toBe(0);
			expect(e.a + e.b).toBe(Math.ceil(e.a / 10) * 10);
		}
	});

	it('back to the previous ten with minus', () => {
		const list = exprs({
			op: '-',
			range: 100,
			gaps: ['b'],
			result: { kind: 'nextTen' },
			count: 20,
			seed: 1
		});
		expect(list.length).toBe(20);
		for (const e of list) {
			expect(e.a % 10).not.toBe(0);
			expect(e.a - e.b).toBe(Math.floor(e.a / 10) * 10);
		}
	});

	it('the ten transition setting does not block "next ten"', () => {
		const list = exprs({
			op: '+',
			range: 100,
			gaps: ['b'],
			tenTransition: 'without',
			result: { kind: 'nextTen' },
			count: 5
		});
		expect(list).toHaveLength(5);
	});

	it('complete to the next hundred in ZR 1000', () => {
		const list = exprs({
			op: '+',
			range: 1000,
			gaps: ['b'],
			result: { kind: 'nextHundred' },
			count: 10,
			seed: 2
		});
		expect(list).toHaveLength(10);
		for (const e of list) {
			expect(e.a % 100).not.toBe(0);
			expect(e.a + e.b).toBe(Math.ceil(e.a / 100) * 100);
		}
	});

	it('combines with fixed numbers (complete 10 with 6 or 7 → nothing within 10)', () => {
		const list = exprs({
			op: '+',
			range: 20,
			gaps: ['b'],
			second: { kind: 'fixed', fixed: '6, 7' },
			result: { kind: 'fixed', fixed: '10' },
			count: 10
		});
		expect(list.map((e) => `${e.a}+${e.b}`).sort()).toEqual(['3+7', '4+6']);
	});

	it('tens as result', () => {
		const list = exprs({
			op: '+',
			range: 100,
			gaps: ['b'],
			result: { kind: 'tens' },
			count: 10,
			seed: 3
		});
		expect(list.every((e) => (e.a + e.b) % 10 === 0)).toBe(true);
	});

	it('warns when no result gap exists and when nothing fits', () => {
		const hint = generateFromWizard({
			op: '+',
			range: 10,
			result: { kind: 'fixed', fixed: '10' },
			count: 3
		});
		expect(hint.warnings.join(' ')).toContain('2. Zahl');
		const none = generateFromWizard({
			op: '+',
			range: 6,
			gaps: ['b'],
			result: { kind: 'fixed', fixed: '7' },
			count: 3
		});
		expect(none.drafts).toHaveLength(0);
		expect(none.warnings.join(' ')).toContain('keine Aufgaben');
	});

	it('suggests names', () => {
		const base = { range: 100, gaps: ['b'] };
		expect(suggestSetName({ ...base, op: '+', result: { kind: 'nextTen' } })).toBe(
			'Ergänzen zum nächsten Zehner'
		);
		expect(suggestSetName({ ...base, op: '-', result: { kind: 'nextTen' } })).toBe(
			'Zurück zum vorigen Zehner'
		);
		expect(suggestSetName({ ...base, range: 1000, op: '+', result: { kind: 'nextHundred' } })).toBe(
			'Ergänzen zum nächsten Hunderter'
		);
		expect(
			suggestSetName({ ...base, range: 10, op: '+', result: { kind: 'fixed', fixed: '10' } })
		).toBe('Ergänzen bis 10');
		expect(
			suggestSetName({ ...base, range: 20, op: '-', result: { kind: 'fixed', fixed: '10' } })
		).toBe('Minus auf 10');
	});
});
