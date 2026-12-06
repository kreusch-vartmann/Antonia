/**
 * Set wizard for quick recognition ("Blitzblick"): quantities and the displays they are shown
 * with become one task per quantity and display, so the same quantity can be practised as
 * fingers, dice and dots in one set.
 */
import { z } from 'zod';
import { QUANTITY_DISPLAYS, type BlitzContent, type TaskOrigin } from './formats/types';
import { DISPLAY_ORDER, QUANTITY_LABEL, QUANTITY_MAX, displaysFor } from './quantity';

export const BLITZ_RANGES = [6, 10, 20, 100] as const;
export const MAX_BLITZ_TASKS = 100;

/** Display times offered in the wizard (ms); the same values as the setting. */
export const FLASH_TIMES = [500, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000];

const SHORT_LABEL = {
	dots: 'Punktfeld',
	dienes: 'Dienes',
	fingers: 'Finger',
	dice: 'Würfel'
} as const;

export const blitzParams = z
	.object({
		op: z.literal('blitz').default('blitz'),
		/** The quantities: from … to, or only the numbers of `fixed` (e.g. "4, 6, 9"). */
		from: z.coerce.number().int().min(1).max(100).default(1),
		to: z.coerce.number().int().min(1).max(100).default(10),
		fixed: z.string().max(200).default(''),
		displays: z.array(z.enum(QUANTITY_DISPLAYS)).default([]),
		flashTime: z.coerce.number().int().min(200).max(10000).default(2000),
		rounds: z.coerce.number().int().min(1).max(3).default(1),
		seed: z.coerce.number().int().default(1)
	})
	.refine((p) => p.from <= p.to, {
		message: '„von“ muss kleiner oder gleich „bis“ sein',
		path: ['from']
	});

export type BlitzParams = z.infer<typeof blitzParams>;

export interface BlitzDraft {
	content: BlitzContent;
	tags: string[];
	origin: TaskOrigin;
}

export interface BlitzResult {
	drafts: BlitzDraft[];
	warnings: string[];
	tags: string[];
	origin: TaskOrigin;
}

function parseNumbers(s: string): number[] {
	return [
		...new Set(
			s
				.split(/[,;\s]+/)
				.filter(Boolean)
				.map(Number)
				.filter((n) => Number.isInteger(n) && n >= 1 && n <= 100)
		)
	].sort((a, b) => a - b);
}

/** The quantities of the set: the fixed numbers if there are any, else from … to. */
export function blitzQuantities(p: Pick<BlitzParams, 'from' | 'to' | 'fixed'>): number[] {
	const fixed = parseNumbers(p.fixed);
	if (fixed.length > 0) return fixed;
	return Array.from({ length: p.to - p.from + 1 }, (_, i) => p.from + i);
}

function rangeOf(max: number): number {
	return BLITZ_RANGES.find((r) => max <= r) ?? 100;
}

function tagsFor(p: BlitzParams, quantities: number[]): string[] {
	const max = quantities.length ? Math.max(...quantities) : p.to;
	const used = DISPLAY_ORDER.filter((d) => p.displays.includes(d));
	return ['Blitzblick', `ZR ${rangeOf(max)}`, ...used.map((d) => SHORT_LABEL[d])];
}

export function generateBlitz(input: unknown): BlitzResult {
	const p = blitzParams.parse(input);
	const quantities = blitzQuantities(p);
	const warnings: string[] = [];
	const tags = tagsFor(p, quantities);
	const origin: TaskOrigin = { kind: 'generator', generator: 'blitz', params: { ...p } };

	if (p.displays.length === 0) {
		return { drafts: [], warnings: ['Bitte mindestens eine Darstellung wählen.'], tags, origin };
	}
	const wanted = DISPLAY_ORDER.filter((d) => p.displays.includes(d));
	for (const d of wanted) {
		const fitting = quantities.filter((n) => n <= QUANTITY_MAX[d]).length;
		if (fitting === 0) {
			warnings.push(
				`${QUANTITY_LABEL[d]} geht nur bis ${QUANTITY_MAX[d]} – bei dieser Auswahl entfällt es.`
			);
		} else if (fitting < quantities.length) {
			warnings.push(
				`${QUANTITY_LABEL[d]} geht nur bis ${QUANTITY_MAX[d]} – bei größeren Mengen entfällt es.`
			);
		}
	}

	let drafts: BlitzDraft[] = quantities.flatMap((n) =>
		displaysFor(n)
			.filter((d) => wanted.includes(d))
			.map((display) => ({ content: { format: 'blitz' as const, n, display }, tags, origin }))
	);
	if (drafts.length > MAX_BLITZ_TASKS) {
		warnings.push(
			`Das wären ${drafts.length} Aufgaben. Es werden nur die ersten ${MAX_BLITZ_TASKS} genommen.`
		);
		drafts = drafts.slice(0, MAX_BLITZ_TASKS);
	}
	if (drafts.length === 0) warnings.push('Mit diesen Einstellungen entstehen keine Aufgaben.');
	return { drafts, warnings, tags, origin };
}

/** A name for the new set, e.g. "Blitzblick bis 10 (Finger, Würfel)". */
export function suggestBlitzName(input: unknown): string {
	const p = blitzParams.parse(input);
	const fixed = parseNumbers(p.fixed);
	const what =
		fixed.length > 0
			? `Blitzblick ${fixed.join(', ')}`
			: p.from > 1
				? `Blitzblick ${p.from} bis ${p.to}`
				: `Blitzblick bis ${p.to}`;
	const used = DISPLAY_ORDER.filter((d) => p.displays.includes(d)).map((d) => SHORT_LABEL[d]);
	const all = used.length === DISPLAY_ORDER.length;
	return (used.length > 0 && !all ? `${what} (${used.join(', ')})` : what).slice(0, 120);
}
