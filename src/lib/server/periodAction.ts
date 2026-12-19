import { fail, type RequestEvent } from '@sveltejs/kit';
import { db, requireTeacher } from '#lib/server/auth/guard.ts';
import { getPreferences, updatePreferences } from '#lib/server/services/preferences.ts';
import { todayBerlin } from '#lib/server/services/sets.ts';
import {
	DEFAULT_PERIOD,
	periodChoiceFromForm,
	resolvePeriod,
	type PeriodChoice,
	type ResolvedPeriod
} from '#lib/domain/period.ts';

/** The saved period of the teacher and the dates it stands for today. */
export async function loadPeriod(
	teacherId: string
): Promise<{ choice: PeriodChoice; period: ResolvedPeriod; today: string }> {
	const prefs = await getPreferences(db(), teacherId);
	const choice = prefs.evaluationPeriod ?? DEFAULT_PERIOD;
	const today = todayBerlin();
	return { choice, period: resolvePeriod(choice, today), today };
}

/** Form action "?/period": saves the evaluation period of the teacher. */
export async function savePeriod(event: RequestEvent) {
	const teacherId = requireTeacher(event);
	const choice = periodChoiceFromForm(await event.request.formData());
	if (!choice)
		return fail(400, { periodError: 'Bitte einen gültigen Zeitraum wählen (Von nicht nach Bis).' });
	await updatePreferences(db(), teacherId, { evaluationPeriod: choice });
	return { periodSaved: true };
}
