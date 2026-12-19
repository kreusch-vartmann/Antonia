import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db, requireTeacher } from '#lib/server/auth/guard.ts';
import { studentReport } from '#lib/server/services/analytics.ts';
import { getStudent } from '#lib/server/services/students.ts';
import { guarded, isUuid, str } from '#lib/server/forms.ts';
import { loadPeriod, savePeriod } from '#lib/server/periodAction.ts';
import { addDays } from '#lib/domain/period.ts';
import { todayBerlin } from '#lib/server/services/sets.ts';
import { setRunTimingExcluded, typicalInputMs } from '#lib/server/services/timing.ts';

export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	if (!isUuid(event.params.id)) error(404, 'Nicht gefunden');
	const s = await getStudent(db(), teacherId, event.params.id);
	if (!s) error(404, 'Nicht gefunden');
	const { choice, period } = await loadPeriod(teacherId);
	const [report, typical] = await Promise.all([
		studentReport(db(), teacherId, s.id, period),
		typicalInputMs(db(), teacherId, [s.id])
	]);
	// the race list shows the last 7 days, counted from the end of the chosen period
	const recentFrom = addDays(period.to, -6);
	return {
		student: { id: s.id, firstName: s.firstName, lastName: s.lastName, displayName: s.displayName },
		choice,
		period,
		recentFrom,
		typicalMs: typical.get(s.id) ?? null,
		report: {
			...report,
			runs: report.runs.map((r) => ({ ...r, recent: todayBerlin(r.startedAt) >= recentFrom }))
		}
	};
};

export const actions: Actions = {
	period: savePeriod,
	timing: async (event) => {
		const teacherId = requireTeacher(event);
		const form = await event.request.formData();
		const runId = str(form, 'runId');
		if (!isUuid(runId)) return;
		return guarded(() =>
			setRunTimingExcluded(db(), teacherId, runId, str(form, 'excluded') === '1')
		);
	}
};
