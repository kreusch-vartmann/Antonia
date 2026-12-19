import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db, requireTeacher } from '#lib/server/auth/guard.ts';
import { runDetail, withLabels } from '#lib/server/services/analytics.ts';
import { isUuid } from '#lib/server/forms.ts';

export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	if (!isUuid(event.params.id)) error(404, 'Nicht gefunden');
	const d = await runDetail(db(), teacherId, event.params.id);
	if (!d) error(404, 'Nicht gefunden');
	return {
		run: d.run,
		setName: d.setName,
		studentName: d.studentName,
		studentId: d.studentId,
		events: withLabels(d.events)
	};
};
