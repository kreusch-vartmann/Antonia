import { describe, expect, it } from 'vitest';
import { ALIENS, BASE_SPECIES, decideSighting, gapFor, type Sighting } from './aliens';
import { rng } from './random';

function simulate(
	studentId: string,
	launches: number,
	setFor: (i: number) => string,
	available = BASE_SPECIES
) {
	const history: Sighting[] = [];
	const random = rng(123);
	for (let i = 0; i < launches; i++) {
		const setId = setFor(i);
		history.push({
			...decideSighting({ studentId, history, setId, available, random }),
			setId
		});
	}
	return history;
}

describe('aliens', () => {
	it('30 different species with unique ids', () => {
		expect(ALIENS).toHaveLength(30);
		expect(new Set(ALIENS.map((a) => a.id)).size).toBe(30);
		expect(new Set(ALIENS.map((a) => `${a.color}|${a.body}|${a.eyes}`)).size).toBe(30);
	});

	it('the first launch brings a new species, then on average every 3rd, from 10 species on every 9th', () => {
		const early: number[] = [];
		const late: number[] = [];
		for (let k = 0; k < 100; k++) {
			const h = simulate(`kind${k}`, 200, (i) => `set${i}`);
			expect(h[0].isNew).toBe(true);
			const news = h.flatMap((x, i) => (x.isNew ? [i] : []));
			expect(news).toHaveLength(BASE_SPECIES);
			for (let j = 1; j < news.length; j++) (j < 10 ? early : late).push(news[j] - news[j - 1]);
		}
		const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
		expect(avg(early)).toBeGreaterThan(2.7);
		expect(avg(early)).toBeLessThan(3.3);
		expect(avg(late)).toBeGreaterThan(8.5);
		expect(avg(late)).toBeLessThan(9.5);
	});

	it('at most one new species per set', () => {
		expect(simulate('a', 40, () => 'nur-ein-set').filter((x) => x.isNew)).toHaveLength(1);
		expect(simulate('b', 40, (i) => (i % 2 ? 'x' : 'y')).filter((x) => x.isNew)).toHaveLength(2);
	});

	it('only the available species; after unlocking all 30', () => {
		const h = simulate('c', 300, (i) => `s${i}`);
		expect(new Set(h.map((x) => x.species)).size).toBe(BASE_SPECIES);
		expect(h.every((x) => ALIENS.findIndex((a) => a.id === x.species) < BASE_SPECIES)).toBe(true);
		const all = simulate('d', 400, (i) => `s${i}`, 30);
		expect(new Set(all.filter((x) => x.isNew).map((x) => x.species)).size).toBe(30);
	});

	it('without a new species: a known one, not the same as last time', () => {
		const h = simulate('e', 30, (i) => (i % 2 ? 'x' : 'y'));
		const second = h.findIndex((x, i) => i > 0 && x.isNew);
		expect(second).toBeGreaterThan(0);
		// from the second species on there is always another one to show
		for (let i = second + 1; i < h.length; i++) expect(h[i].species).not.toBe(h[i - 1].species);
	});

	it('the gap is fixed per child and number of species', () => {
		expect(gapFor('kind', 3)).toBe(gapFor('kind', 3));
		expect([2, 3, 4]).toContain(gapFor('kind', 3));
		expect([7, 8, 9, 10, 11]).toContain(gapFor('kind', 12));
	});
});
