import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db, requireTeacher } from '#lib/server/auth/guard.ts';
import { runsForStudentSet } from '#lib/server/services/analytics.ts';
import { isUuid } from '#lib/server/forms.ts';
import { RUN_MODES, type RunMode } from '#lib/domain/modes.ts';

export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	const { studentId, setId } = event.params;
	if (!isUuid(studentId) || !isUuid(setId)) error(404, 'Nicht gefunden');
	const m = event.url.searchParams.get('mode');
	const mode = RUN_MODES.includes(m as RunMode) ? (m as RunMode) : null;
	const d = await runsForStudentSet(db(), teacherId, studentId, setId, mode);
	if (!d) error(404, 'Nicht gefunden');
	return { ...d, mode };
};
