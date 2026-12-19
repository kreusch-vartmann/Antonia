/** Evaluation period of the teacher (overview and report of a child). */
export type PeriodChoice =
	| { kind: 'last7' }
	| { kind: 'last14' }
	/** `to` is a date (YYYY-MM-DD) or 'today' (moves along with the current day). */
	| { kind: 'range'; from: string; to: string };

export interface ResolvedPeriod {
	from: string; // YYYY-MM-DD
	to: string; // YYYY-MM-DD
}

export const DEFAULT_PERIOD: PeriodChoice = { kind: 'last14' };

const dateRe = /^\d{4}-\d{2}-\d{2}$/;

export function isDay(s: unknown): s is string {
	return typeof s === 'string' && dateRe.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
}

/** Adds n days to a day (YYYY-MM-DD), n may be negative. */
export function addDays(day: string, n: number): string {
	const d = new Date(`${day}T12:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

export function resolvePeriod(c: PeriodChoice, today: string): ResolvedPeriod {
	if (c.kind === 'last7') return { from: addDays(today, -6), to: today };
	if (c.kind === 'last14') return { from: addDays(today, -13), to: today };
	return { from: c.from, to: c.to === 'today' ? today : c.to };
}

/** Validates stored or submitted data; null if invalid. */
export function parsePeriodChoice(v: unknown): PeriodChoice | null {
	if (!v || typeof v !== 'object') return null;
	const o = v as Record<string, unknown>;
	if (o.kind === 'last7' || o.kind === 'last14') return { kind: o.kind };
	if (o.kind !== 'range' || !isDay(o.from)) return null;
	if (o.to === 'today') return { kind: 'range', from: o.from, to: 'today' };
	if (!isDay(o.to) || o.to < o.from) return null;
	return { kind: 'range', from: o.from, to: o.to };
}

/** Form fields: kind, from, to, untilToday ("on"). */
export function periodChoiceFromForm(form: FormData): PeriodChoice | null {
	const kind = String(form.get('kind') ?? '');
	const to = form.get('untilToday') === 'on' ? 'today' : String(form.get('to') ?? '');
	return parsePeriodChoice({ kind, from: String(form.get('from') ?? ''), to });
}
