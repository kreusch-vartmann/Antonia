/**
 * Aliens of the rocket game: 30 species (20 from the start, the teacher can unlock 10 more) and
 * the rule which alien the child sees after a successful launch.
 */
import { rng } from './random';

export const ALIEN_POSES = ['wave', 'cheer', 'clap', 'jump', 'backflip'] as const;
export type AlienPose = (typeof ALIEN_POSES)[number];

export const POSE_LABEL: Record<AlienPose, string> = {
	wave: 'winkt',
	cheer: 'jubelt',
	clap: 'klatscht',
	jump: 'hüpft',
	backflip: 'macht einen Salto'
};

export type AlienBody = 'round' | 'tall' | 'blob' | 'square' | 'pear';
export type AlienFeature = 'none' | 'spots' | 'horn' | 'ears' | 'stripes';

export interface AlienSpecies {
	id: string;
	name: string;
	body: AlienBody;
	eyes: 1 | 2 | 3;
	antennae: 0 | 1 | 2;
	feature: AlienFeature;
	color: string;
	dark: string;
}

const NAMES = [
	'Blubbo',
	'Zirpa',
	'Momo',
	'Kiko',
	'Fizzel',
	'Plonk',
	'Wubbi',
	'Tuli',
	'Gloop',
	'Nuki',
	'Rilla',
	'Snorri',
	'Pixa',
	'Lumo',
	'Zabbel',
	'Quabbel',
	'Tamtam',
	'Fluffo',
	'Jupsi',
	'Koko',
	'Brumm',
	'Wusel',
	'Pipsa',
	'Trudi',
	'Zuzu',
	'Bobbel',
	'Lilo',
	'Mumpf',
	'Schnuffi',
	'Glitzi'
] as const;

const BODIES: AlienBody[] = ['round', 'tall', 'blob', 'square', 'pear'];
const EYES: (1 | 2 | 3)[] = [2, 1, 3];
const ANTENNAE: (0 | 1 | 2)[] = [1, 2, 0];
const FEATURES: AlienFeature[] = ['none', 'spots', 'horn', 'ears', 'stripes'];
const COLORS: [string, string][] = [
	['#7ac943', '#4d8a24'],
	['#a879e0', '#6c45a8'],
	['#f39a3d', '#b8661a'],
	['#f07ab6', '#b24680'],
	['#3cc4b4', '#1f8579'],
	['#f2cf3a', '#b0901a'],
	['#5aa7f0', '#2f6fb0'],
	['#ec6a5c', '#a8392e'],
	['#b5d93b', '#7c9a1c'],
	['#c49a6c', '#86643f']
];

export const ALIENS: AlienSpecies[] = NAMES.map((name, i) => ({
	id: `a${String(i + 1).padStart(2, '0')}`,
	name,
	body: BODIES[i % 5],
	eyes: EYES[Math.floor(i / 5) % 3],
	antennae: ANTENNAE[(i + Math.floor(i / 3)) % 3],
	feature: FEATURES[(i * 3) % 5],
	color: COLORS[i % 10][0],
	dark: COLORS[i % 10][1]
}));

/** Species a child can find from the start. */
export const BASE_SPECIES = 20;
/** Species the teacher unlocks at once when the child has found all. */
export const UNLOCK_STEP = 10;
/** After this many species new ones come more rarely. */
export const EARLY_SPECIES = 10;
/** Successful launches until the next new species (this one included), chosen per child. */
export const GAP_EARLY = [2, 3, 4] as const; // on average every 3rd launch
export const GAP_LATE = [7, 8, 9, 10, 11] as const; // on average every 9th launch

export function alienById(id: string): AlienSpecies {
	return ALIENS.find((a) => a.id === id) ?? ALIENS[0];
}

/** FNV-1a, a small stable string hash. */
export function hashString(s: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/** Launches from the last new species up to the next one; `seen` = species found so far. */
export function gapFor(studentId: string, seen: number): number {
	const list = seen < EARLY_SPECIES ? GAP_EARLY : GAP_LATE;
	const r = rng(hashString(`${studentId}:${seen}`))();
	return list[Math.floor(r * list.length)];
}

export interface Sighting {
	species: string;
	pose: AlienPose;
	/** The child sees this species for the first time. */
	isNew: boolean;
	/** The set of the launch (null: the set was deleted). */
	setId: string | null;
}

/**
 * The alien of the next successful launch.
 * - The very first launch always shows a new species.
 * - Afterwards a new species comes after `gapFor` launches (on average 3, from 10 species on 9),
 *   but at most once per set: a set that already brought a new species never brings another.
 * - Otherwise one of the species seen so far comes, if possible not the same as last time, and
 *   if possible in a pose the child has no photo of yet.
 */
export function decideSighting(input: {
	studentId: string;
	/** Earlier sightings of the child, oldest first. */
	history: Sighting[];
	setId: string;
	/** Number of species the child can find (20, after unlocking 30). */
	available: number;
	random: () => number;
}): Omit<Sighting, 'setId'> {
	const { history, random } = input;
	const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
	const seen: string[] = [];
	for (const h of history) if (h.isNew && !seen.includes(h.species)) seen.push(h.species);
	const lastNew = history.map((h) => h.isNew).lastIndexOf(true);
	const sinceNew = lastNew < 0 ? history.length : history.length - 1 - lastNew;
	const limit = Math.min(input.available, ALIENS.length);
	const pool = ALIENS.slice(0, limit).filter((a) => !seen.includes(a.id));
	const setUsed = history.some((h) => h.isNew && h.setId === input.setId);
	const due = seen.length === 0 || sinceNew + 1 >= gapFor(input.studentId, seen.length);
	if (pool.length > 0 && !setUsed && due) {
		return { species: pick(pool).id, pose: pick(ALIEN_POSES), isNew: true };
	}
	const last = history.at(-1)?.species;
	const choices = seen.length > 1 ? seen.filter((s) => s !== last) : seen;
	const species = pick(choices);
	const posesSeen = new Set(history.filter((h) => h.species === species).map((h) => h.pose));
	const fresh = ALIEN_POSES.filter((p) => !posesSeen.has(p));
	const lastPose = history.filter((h) => h.species === species).at(-1)?.pose;
	const poses = fresh.length > 0 ? fresh : ALIEN_POSES.filter((p) => p !== lastPose);
	return { species, pose: pick(poses), isNew: false };
}
