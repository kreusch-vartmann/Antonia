/** Per-teacher preferences (stored as JSON on the teacher). */
import type { SettingsLayer } from './settings';
import type { PeriodChoice } from './period';

export interface TeacherPreferences {
	/** Display settings (material, colours) that new sets start with. */
	setDefaults?: SettingsLayer;
	/** Order of the headings on the set overview, e.g. ["range:zr10", "custom:<uuid>"]. */
	headingOrder?: string[];
	/** Period of the evaluation (overview and report of a child). */
	evaluationPeriod?: PeriodChoice;
}
