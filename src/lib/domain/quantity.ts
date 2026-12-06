/**
 * Quick recognition ("Blitzblick"): which displays fit which quantity, and the patterns of the
 * finger and dice pictures. The dot field and the base-ten material come from `visuals.ts`.
 */
import { QUANTITY_DISPLAYS, type QuantityDisplay } from './formats/types';

export const QUANTITY_MIN = 1;
export const QUANTITY_MAX_ALL = 100;

/** Largest quantity each display can show. */
export const QUANTITY_MAX: Record<QuantityDisplay, number> = {
	dots: 100,
	dienes: 100,
	fingers: 10,
	dice: 6
};

export const QUANTITY_LABEL: Record<QuantityDisplay, string> = {
	dots: 'Punktfeld',
	dienes: 'Dienes-Material',
	fingers: 'Fingerbild',
	dice: 'Würfelbild'
};

/** Order in which the displays are offered and generated. */
export const DISPLAY_ORDER: QuantityDisplay[] = ['fingers', 'dice', 'dots', 'dienes'];

export function fitsDisplay(n: number, display: QuantityDisplay): boolean {
	return Number.isInteger(n) && n >= QUANTITY_MIN && n <= QUANTITY_MAX[display];
}

/** All displays that can show the quantity, in the order of `DISPLAY_ORDER`. */
export function displaysFor(n: number): QuantityDisplay[] {
	return DISPLAY_ORDER.filter((d) => fitsDisplay(n, d));
}

export function isQuantityDisplay(value: unknown): value is QuantityDisplay {
	return (QUANTITY_DISPLAYS as readonly string[]).includes(value as string);
}

export type Finger = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';

export interface FingerPattern {
	/** Stretched fingers of the left hand (shown on the left of the picture). */
	left: Finger[];
	/** Stretched fingers of the right hand; empty up to 5 (then only one hand is drawn). */
	right: Finger[];
}

const ALL: Finger[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const COUNTING: Finger[] = ['thumb', 'index', 'middle', 'ring'];

/**
 * Up to 5 one hand, from 6 the left hand is complete and the right one adds the rest.
 * Counting starts at the thumb; only the 4 uses the four fingers without the thumb.
 */
export const FINGER_PATTERNS: Record<number, FingerPattern> = {
	1: { left: ['thumb'], right: [] },
	2: { left: ['thumb', 'index'], right: [] },
	3: { left: ['thumb', 'index', 'middle'], right: [] },
	4: { left: ['index', 'middle', 'ring', 'pinky'], right: [] },
	5: { left: ALL, right: [] },
	6: { left: ALL, right: COUNTING.slice(0, 1) },
	7: { left: ALL, right: COUNTING.slice(0, 2) },
	8: { left: ALL, right: COUNTING.slice(0, 3) },
	9: { left: ALL, right: COUNTING },
	10: { left: ALL, right: ALL }
};

/** Pips of a die on a 3 × 3 grid as [column, row] with 0 = left/top. */
export const DICE_PIPS: Record<number, [number, number][]> = {
	1: [[1, 1]],
	2: [
		[2, 0],
		[0, 2]
	],
	3: [
		[2, 0],
		[1, 1],
		[0, 2]
	],
	4: [
		[0, 0],
		[2, 0],
		[0, 2],
		[2, 2]
	],
	5: [
		[0, 0],
		[2, 0],
		[1, 1],
		[0, 2],
		[2, 2]
	],
	6: [
		[0, 0],
		[0, 1],
		[0, 2],
		[2, 0],
		[2, 1],
		[2, 2]
	]
};
