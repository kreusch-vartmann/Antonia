import type { RunMode } from './modes';
import type { TaskContent } from './formats/types';
import { formatOf } from './formats/index';

/** Months of data used for the typical time per input (target time suggestion). */
export const TYPICAL_TIME_MONTHS = 12;
/** Factor on top of the typical time for the race against the clock (generous, so the child is not rushed). */
export const TARGET_BUFFER = 2;

/**
 * Whether the times of a run count for the typical time per input: finished runs and runs
 * that ran out of time; an engine failure only in "Fehlerfrei"; never excluded or aborted runs.
 */
export function countsForTiming(status: string, mode: RunMode, excluded: boolean): boolean {
	if (excluded) return false;
	if (status === 'finished' || status === 'timeUp') return true;
	return status === 'failed' && mode === 'flawless';
}

/** Inputs confirmed with the tick in one pass (a decomposed task has several). */
export function inputCount(contents: TaskContent[]): number {
	return contents.reduce((n, c) => n + formatOf(c).steps(c), 0);
}

/** Without measured times: about 12 seconds per task, rounded to 15 s (as before). */
export function defaultTargetSeconds(tasks: number): number {
	return tasks > 0 ? Math.max(30, Math.round((tasks * 12) / 15) * 15) : 0;
}

/** Target time in seconds: typical time per input × inputs × 2, rounded up. */
export function suggestTargetSeconds(
	typicalMs: number | null,
	inputs: number,
	tasks: number
): number {
	if (typicalMs === null || typicalMs <= 0 || inputs <= 0) return defaultTargetSeconds(tasks);
	return Math.max(10, Math.ceil((typicalMs * inputs * TARGET_BUFFER) / 1000));
}

/** Average of the known times (null and 0 are ignored); null if none is known. */
export function averageMs(values: (number | null | undefined)[]): number | null {
	const xs = values.filter((v): v is number => typeof v === 'number' && v > 0);
	return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}
