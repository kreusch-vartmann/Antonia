import { rng } from './random';
import { describe, expect, it } from 'vitest';
import {
	MAZE_FORKS,
	MIN_CHANGED_FORKS,
	allObstacles,
	buildMaze,
	corridors,
	forkBonus,
	newMazeSeed,
	shortChoices,
	shortSides,
	shortCounts,
	walk,
	type Branch
} from './maze';

const longChoices = (m: ReturnType<typeof buildMaze>): Branch[] =>
	m.forks.map((f) => (f.short === 0 ? 1 : 0));

describe('labyrinth', () => {
	it('the shortest way has exactly n obstacles, the longest n + 3, for every size', () => {
		for (let n = 1; n <= 60; n++) {
			const c = shortCounts(n);
			expect([...c.commons, ...c.branches].reduce((a, b) => a + b, 0)).toBe(n);
			expect(c.commons[MAZE_FORKS]).toBeGreaterThanOrEqual(1);
			for (const seed of [1, 2, 3, 99, 12345]) {
				const m = buildMaze(seed, 0, n);
				expect(walk(m, shortChoices(m), 0).obstacles).toHaveLength(n);
				expect(walk(m, longChoices(m), 0).obstacles).toHaveLength(n + 3);
				expect(longChoices(m).reduce<number>((s, b, i) => s + forkBonus(m, i, b), 0)).toBe(3);
			}
		}
	});

	it('the run cannot end before the last fork: obstacles follow it on every way', () => {
		const m = buildMaze(5, 0, 1);
		const before = walk(m, shortChoices(m).slice(0, 2), 0);
		expect(before.openFork).toBe(2);
		expect(before.obstacles.length).toBeLessThan(1);
	});

	it('the way stops at the first open fork and keeps its beginning when the child chooses', () => {
		const m = buildMaze(7, 0, 9);
		const open = walk(m, [], 0);
		expect(open.openFork).toBe(0);
		const next = walk(m, [1], 0);
		expect(next.openFork).toBe(1);
		expect(next.points.slice(0, open.points.length)).toEqual(open.points);
		const done = walk(m, [1, 0, 1], 2);
		expect(done.openFork).toBeNull();
		expect(done.end).toBe(done.points.length - 1);
		for (let i = 1; i < done.points.length; i++)
			expect(done.points[i].x).toBeGreaterThanOrEqual(done.points[i - 1].x);
	});

	it('repeated tasks get obstacles in front of the exit', () => {
		const m = buildMaze(3, 0, 4);
		const a = walk(m, shortChoices(m), 0);
		const b = walk(m, shortChoices(m), 2);
		expect(b.obstacles).toHaveLength(a.obstacles.length + 2);
		expect(b.points.at(-1)!.x).toBe(a.points.at(-1)!.x + 4);
	});

	it('every obstacle lies on a corridor; the same seed gives the same labyrinth', () => {
		const m = buildMaze(42, 3, 12);
		const lines = corridors(m, 1);
		for (const o of allObstacles(m, 1)) {
			const onLine = lines.some((l) =>
				l.some(
					(p, i) =>
						i > 0 &&
						p.y === o.y &&
						l[i - 1].y === o.y &&
						Math.min(p.x, l[i - 1].x) < o.x &&
						Math.max(p.x, l[i - 1].x) > o.x
				)
			);
			expect(onLine).toBe(true);
		}
		expect(buildMaze(42, 3, 12)).toEqual(m);
		expect(buildMaze(42, 8, 12).world).toBe(3);
	});

	it('branches have different shapes, obstacles never stand on a step', () => {
		const shapes = new Set<number>();
		for (let seed = 1; seed <= 40; seed++) {
			const m = buildMaze(seed, 0, 30);
			for (const f of m.forks)
				for (const b of [0, 1] as const) {
					shapes.add(f.runs[b].length);
					expect(f.runs[b][0].from).toBe(f.at.x);
					expect(f.runs[b].at(-1)!.to).toBe(f.merge.x);
					for (const o of f.obstacles[b])
						expect(f.runs[b].some((r) => r.y === o.y && o.x > r.from && o.x < r.to)).toBe(true);
				}
		}
		// straight and stepped branches both occur
		expect([...shapes].sort()).toEqual([1, 2]);
	});

	it('the short sides depend on the seed only, not on the number of tasks or the world', () => {
		for (const seed of [3, 77, 4242])
			for (const n of [1, 5, 20, 60])
				expect(buildMaze(seed, n, n).forks.map((f) => f.short)).toEqual(shortSides(seed));
	});

	it('a new labyrinth in a world changes the short way at two forks or more', () => {
		const next = rng(9);
		const seed = () => Math.floor(next() * 2 ** 31);
		expect(newMazeSeed(null, () => 5)).toBe(5);
		for (let i = 0; i < 200; i++) {
			const previous = seed();
			const fresh = newMazeSeed(previous, seed);
			const changed = shortSides(fresh).filter((b, k) => b !== shortSides(previous)[k]).length;
			expect(changed).toBeGreaterThanOrEqual(MIN_CHANGED_FORKS);
		}
	});
});
