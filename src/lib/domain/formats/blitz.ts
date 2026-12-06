/**
 * Format "blitz" (quick recognition): a structured quantity is shown briefly and the child
 * says how many there are. The picture is never part of the presentation, the engine shows it.
 */
import { z } from 'zod';
import { QUANTITY_DISPLAYS, type BlitzContent, type HintVisual, type TaskFormat } from './types';
import { QUANTITY_LABEL, QUANTITY_MAX, fitsDisplay } from '../quantity';

export const blitzSchema = z
	.object({
		format: z.literal('blitz'),
		n: z.number().int().min(1, 'Die Menge muss mindestens 1 sein.').max(100, 'Höchstens 100.'),
		display: z.enum(QUANTITY_DISPLAYS)
	})
	.superRefine((c, ctx) => {
		if (!fitsDisplay(c.n, c.display)) {
			ctx.addIssue({
				code: 'custom',
				message: `${QUANTITY_LABEL[c.display]} geht nur bis ${QUANTITY_MAX[c.display]}.`
			});
		}
	});

function parseGiven(given: string): number | null {
	const t = given.trim();
	return /^\d{1,6}$/.test(t) ? Number(t) : null;
}

function visual(c: BlitzContent): Extract<HintVisual, { kind: 'quantity' }> {
	return { kind: 'quantity', n: c.n, display: c.display };
}

function reverseDigits(n: number) {
	return Number(String(n).split('').reverse().join(''));
}

export const blitz: TaskFormat<BlitzContent> = {
	id: 'blitz',
	label: 'Blitzblick',

	validate(content) {
		const parsed = blitzSchema.safeParse(content);
		if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'ungültig' };
		return { ok: true, content: parsed.data as BlitzContent };
	},

	present() {
		return {
			question: 'Wie viele?',
			parts: [{ kind: 'gap', role: 'result' }],
			speech: 'Wie viele hast du gesehen?'
		};
	},

	steps() {
		return 1;
	},

	expected(c) {
		return c.n;
	},

	solved(c) {
		return `${c.n} (${QUANTITY_LABEL[c.display]})`;
	},

	label1(c) {
		return `Blitzblick ${c.n} · ${QUANTITY_LABEL[c.display]}`;
	},

	check(c, given) {
		return parseGiven(given) === c.n;
	},

	solution(c) {
		return String(c.n);
	},

	hint(c) {
		return { text: '', visual: visual(c) };
	},

	distractors(c, count, rng) {
		const max = QUANTITY_MAX[c.display];
		const cands = [c.n + 1, c.n - 1, c.n + 2, c.n - 2];
		if (c.display !== 'dice') cands.push(c.n + 5, c.n - 5);
		if (c.n >= 10) cands.push(c.n + 10, c.n - 10, reverseDigits(c.n));
		cands.push(c.n + 3, c.n - 3);
		const pool = [...new Set(cands)]
			.filter((d) => d >= 1 && d <= max && d !== c.n)
			.slice(0, Math.max(count + 2, 4));
		for (let i = pool.length - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[pool[i], pool[j]] = [pool[j], pool[i]];
		}
		return pool.slice(0, count);
	},

	errorPattern(c, given) {
		const g = parseGiven(given);
		if (g === null) return 'invalid';
		if (g === c.n) return null;
		const d = Math.abs(g - c.n);
		if (d === 1) return 'offByOne';
		if (d === 5) return 'offByFive';
		if (d === 10) return 'offByTen';
		if (c.n >= 10 && reverseDigits(g) === c.n) return 'digitSwap';
		return null;
	},

	family(c) {
		return `Blitzblick ${QUANTITY_LABEL[c.display]}`;
	},

	flash: visual
};
