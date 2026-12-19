import type { Actions, PageServerLoad } from './$types';
import { db, requireTeacher } from '#lib/server/auth/guard.ts';
import { overview } from '#lib/server/services/analytics.ts';
import { listSets } from '#lib/server/services/sets.ts';
import { listGroups } from '#lib/server/services/groups.ts';
import { loadPeriod, savePeriod } from '#lib/server/periodAction.ts';

export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	const { choice, period } = await loadPeriod(teacherId);
	const [students, groups, sets] = await Promise.all([
		overview(db(), teacherId, period),
		listGroups(db(), teacherId),
		listSets(db(), teacherId)
	]);
	return { students, groups, setCount: sets.length, choice, period };
};

export const actions: Actions = { period: savePeriod };
