/**
 * Labyrinth: a fixed sequence of corridors and three forks. Every way leads to the exit, there
 * are no dead ends. At each fork one branch has exactly one obstacle more than the other, so a
 * child that always takes the longer way solves at most 3 tasks more than the set has.
 *
 * Coordinates are grid units: x grows to the right, y = 0 is the middle line, branches run
 * above (y < 0) and below (y > 0).
 */
import { rng } from './random';

export const MAZE_WORLDS = [
	{
		id: 'forest',
		label: 'Zauberwald',
		floor: '#eef6df',
		wall: '#6aa354',
		edge: '#3f6e31',
		obstacle: 'log'
	},
	{
		id: 'ice',
		label: 'Eiswelt',
		floor: '#f2f8fc',
		wall: '#8ec3e2',
		edge: '#4f88ab',
		obstacle: 'ice'
	},
	{
		id: 'desert',
		label: 'Wüste',
		floor: '#fdf3da',
		wall: '#dcae66',
		edge: '#a3773a',
		obstacle: 'cactus'
	},
	{
		id: 'castle',
		label: 'Burg',
		floor: '#f0eeea',
		wall: '#9a9286',
		edge: '#5f584e',
		obstacle: 'gate'
	},
	{
		id: 'sea',
		label: 'Meeresgrund',
		floor: '#e3f5f2',
		wall: '#4b9ea8',
		edge: '#2b6970',
		obstacle: 'shell'
	}
] as const;

export type MazeObstacleKind = (typeof MAZE_WORLDS)[number]['obstacle'];

/** Colour of the avatar and of the way on a certificate; the same in every world. */
export const AVATAR_COLOR = '#7b4fc9';

/** Number of forks in every labyrinth (= at most this many extra tasks). */
export const MAZE_FORKS = 3;
/** A new labyrinth in a world puts the short way on the other side at this many forks or more. */
export const MIN_CHANGED_FORKS = 2;
/** Distance between two obstacles. */
const STEP = 2;
/** The avatar waits this far in front of an obstacle. */
const STAND = 0.9;

export interface Pt {
	x: number;
	y: number;
}

/** A straight horizontal part of a branch. */
export interface Run {
	y: number;
	from: number;
	to: number;
}

export interface Fork {
	index: number;
	/** Where the way splits and where both branches meet again (both on y = 0). */
	at: Pt;
	merge: Pt;
	/** The horizontal parts of the upper (0) and lower (1) branch, from left to right. */
	runs: [Run[], Run[]];
	/** The branch with fewer obstacles. */
	short: 0 | 1;
	/** Obstacles on the upper (0) and lower (1) branch. */
	obstacles: [Pt[], Pt[]];
}

export interface MazeLayout {
	seed: number;
	world: number;
	n: number;
	/** commons[i] lies in front of fork i; commons[MAZE_FORKS] after the last fork. */
	commons: Pt[][];
	forks: Fork[];
	/** Start of the exit corridor (repeated tasks get their obstacles there). */
	exitStart: Pt;
}

export type Branch = 0 | 1;

/**
 * Obstacles on the shortest way: per common part and per short branch. They add up to n. The
 * part after the last fork always has at least one obstacle, so the run cannot end before the
 * child has chosen at every fork.
 */
export function shortCounts(n: number): { commons: number[]; branches: number[] } {
	const total = Math.max(1, Math.floor(n));
	const perBranch = Math.floor(total / 8);
	const rest = total - MAZE_FORKS * perBranch;
	const parts = MAZE_FORKS + 1;
	// the remainder goes to the last part first, then from the front
	const order = [MAZE_FORKS, ...Array.from({ length: MAZE_FORKS }, (_, i) => i)];
	const commons = Array.from({ length: parts }, () => Math.floor(rest / parts));
	for (let k = 0; k < rest % parts; k++) commons[order[k]] += 1;
	return { commons, branches: Array.from({ length: MAZE_FORKS }, () => perBranch) };
}

function row(count: number, y: number, fromX: number): Pt[] {
	return Array.from({ length: count }, (_, i) => ({ x: fromX + STEP * (i + 1), y }));
}

/**
 * The horizontal parts of one branch from x to x + len. `side` is -1 (above) or 1 (below). A
 * straight branch has one part; a stepped one changes its depth halfway, always between two
 * obstacles (obstacles stand at even distances from x, the step at an odd one).
 */
function branchRuns(x: number, len: number, side: -1 | 1, r: () => number): Run[] {
	const deep = r() < 0.5 ? 2 : 3;
	const stepped = r() < 0.5 && len >= 2 * STEP;
	if (!stepped) return [{ y: side * deep, from: x, to: x + len }];
	const at = x + STEP * Math.floor(len / STEP / 2) + 1;
	const other = deep === 2 ? 3 : 2;
	return [
		{ y: side * deep, from: x, to: at },
		{ y: side * other, from: at, to: x + len }
	];
}

function placeOn(runs: Run[], count: number, x: number): Pt[] {
	return row(count, 0, x).map((p) => ({
		x: p.x,
		y: runs.find((run) => p.x > run.from && p.x < run.to)!.y
	}));
}

/** The labyrinth of a child with a set: the same seed and world give the same labyrinth. */
export function buildMaze(seed: number, world: number, n: number): MazeLayout {
	const r = rng(seed);
	const { commons: cc, branches } = shortCounts(n);
	const commons: Pt[][] = [];
	const forks: Fork[] = [];
	let x = 0;
	for (let i = 0; i <= MAZE_FORKS; i++) {
		commons.push(row(cc[i], 0, x));
		x += STEP * (cc[i] + 1);
		if (i === MAZE_FORKS) break;
		// always the same number of random draws per fork, so `short` depends on the seed only
		const short: Branch = r() < 0.5 ? 0 : 1;
		const counts: [number, number] =
			short === 0 ? [branches[i], branches[i] + 1] : [branches[i] + 1, branches[i]];
		const len = STEP * (Math.max(counts[0], counts[1]) + 1);
		const runs: [Run[], Run[]] = [branchRuns(x, len, -1, r), branchRuns(x, len, 1, r)];
		forks.push({
			index: i,
			at: { x, y: 0 },
			merge: { x: x + len, y: 0 },
			runs,
			short,
			obstacles: [placeOn(runs[0], counts[0], x), placeOn(runs[1], counts[1], x)]
		});
		x += len;
	}
	return {
		seed,
		world: world % MAZE_WORLDS.length,
		n: Math.max(1, Math.floor(n)),
		commons,
		forks,
		exitStart: { x, y: 0 }
	};
}

/** At each fork: which branch is the short one. Depends only on the seed. */
export function shortSides(seed: number): Branch[] {
	return buildMaze(seed, 0, 1).forks.map((f) => f.short);
}

/**
 * Seed for a new labyrinth: the short way lies on the other side at MIN_CHANGED_FORKS forks or
 * more than in `previous` (the last labyrinth of the child in the same world), so the child has
 * to find the way anew.
 */
export function newMazeSeed(previous: number | null, nextSeed: () => number): number {
	let seed = nextSeed();
	if (previous === null) return seed;
	const before = shortSides(previous);
	// every try succeeds with probability 1/2: 100 tries practically never fail
	for (let i = 0; i < 100; i++) {
		const now = shortSides(seed);
		if (now.filter((b, k) => b !== before[k]).length >= MIN_CHANGED_FORKS) return seed;
		seed = nextSeed();
	}
	return seed;
}

/** Extra tasks for taking this branch (0 for the short one, 1 for the long one). */
export function forkBonus(m: MazeLayout, fork: number, branch: Branch): number {
	const f = m.forks[fork];
	return f.obstacles[branch].length - f.obstacles[f.short].length;
}

export interface Walk {
	/** The way of the avatar from the start, as a polyline. */
	points: Pt[];
	/** stops[k]: index in `points` where the avatar waits in front of obstacle k. */
	stops: number[];
	/** The obstacles on the way, in walking order. */
	obstacles: Pt[];
	/** The fork where the child has to choose next; null when all forks are chosen. */
	openFork: number | null;
	/** Index in `points` of the end: the open fork, or the exit. */
	end: number;
}

function exitObstacles(m: MazeLayout, repeats: number): Pt[] {
	return row(Math.max(0, repeats), 0, m.exitStart.x);
}

/** The exit (behind the obstacles of repeated tasks). */
export function exitPoint(m: MazeLayout, repeats: number): Pt {
	return { x: m.exitStart.x + STEP * (Math.max(0, repeats) + 1), y: 0 };
}

/**
 * The way through the labyrinth for the choices made so far. It ends at the first fork without a
 * choice, or at the exit. `repeats`: obstacles for repeated tasks in the exit corridor.
 */
export function walk(m: MazeLayout, choices: Branch[], repeats: number): Walk {
	const points: Pt[] = [{ x: 0, y: 0 }];
	const stops: number[] = [];
	const obstacles: Pt[] = [];
	const pass = (list: Pt[]) => {
		for (const o of list) {
			points.push({ x: o.x - STAND, y: o.y });
			stops.push(points.length - 1);
			obstacles.push(o);
		}
	};
	for (let i = 0; i <= MAZE_FORKS; i++) {
		pass(m.commons[i]);
		if (i === MAZE_FORKS) break;
		const f = m.forks[i];
		points.push(f.at);
		const b = choices[i];
		if (b !== 0 && b !== 1)
			return { points, stops, obstacles, openFork: i, end: points.length - 1 };
		for (const run of f.runs[b]) {
			points.push({ x: run.from, y: run.y });
			pass(f.obstacles[b].filter((o) => o.x > run.from && o.x < run.to));
			points.push({ x: run.to, y: run.y });
		}
		points.push(f.merge);
	}
	pass(exitObstacles(m, repeats));
	points.push(exitPoint(m, repeats));
	return { points, stops, obstacles, openFork: null, end: points.length - 1 };
}

/** The corridor of one branch as a polyline, from the fork to where the branches meet. */
function branchLine(f: Fork, b: Branch): Pt[] {
	return [
		f.at,
		...f.runs[b].flatMap((run) => [
			{ x: run.from, y: run.y },
			{ x: run.to, y: run.y }
		]),
		f.merge
	];
}

/** All corridors to draw (polylines), including both branches of every fork. */
export function corridors(m: MazeLayout, repeats: number): Pt[][] {
	const lines: Pt[][] = [];
	let from: Pt = { x: -1, y: 0 };
	for (const f of m.forks) {
		lines.push([from, f.at]);
		lines.push(branchLine(f, 0), branchLine(f, 1));
		from = f.merge;
	}
	lines.push([from, exitPoint(m, repeats)]);
	return lines;
}

/** Every obstacle of the labyrinth (both branches of every fork and the exit corridor). */
export function allObstacles(m: MazeLayout, repeats: number): Pt[] {
	return [
		...m.commons.flat(),
		...m.forks.flatMap((f) => [...f.obstacles[0], ...f.obstacles[1]]),
		...exitObstacles(m, repeats)
	];
}

/** Choices of the shortest way (for the picture on a certificate when choices are missing). */
export function shortChoices(m: MazeLayout): Branch[] {
	return m.forks.map((f) => f.short);
}
