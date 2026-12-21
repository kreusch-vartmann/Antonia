import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db, requireTeacher } from '#lib/server/auth/guard.ts';
import { assign, getSet } from '#lib/server/services/sets.ts';
import { listStudents } from '#lib/server/services/students.ts';
import { listGroups } from '#lib/server/services/groups.ts';
import { guarded, isUuid, str, strs } from '#lib/server/forms.ts';
import { RUN_MODES } from '#lib/domain/modes.ts';
import { cleanScenarios } from '#lib/domain/scenarios.ts';
import { ValidationError } from '#lib/server/services/accounts.ts';
import { setWorkload, suggestTargets } from '#lib/server/services/timing.ts';

export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	const ids = [...new Set(event.url.searchParams.getAll('set').filter(isUuid))].slice(0, 50);
	const sets = (
		await Promise.all(
			ids.map(async (id) => {
				const s = await getSet(db(), teacherId, id);
				if (!s || s.archived) return null;
				const w = await setWorkload(db(), teacherId, id);
				return { id: s.id, name: s.name, tasks: w.tasks, inputs: w.inputs };
			})
		)
	).filter((s) => s !== null);
	if (sets.length === 0) redirect(303, '/lehrkraft/sets');
	const [students, groups] = await Promise.all([
		listStudents(db(), teacherId),
		listGroups(db(), teacherId)
	]);
	return { sets, students, groups };
};

export const actions: Actions = {
	assign: async (event) => {
		const teacherId = requireTeacher(event);
		const form = await event.request.formData();
		const setIds = strs(form, 'set').filter(isUuid);
		const studentIds = strs(form, 'studentId').filter(isUuid);
		const targetMode = str(form, 'targetMode') === 'same' ? 'same' : 'each';
		return guarded(async () => {
			if (studentIds.length === 0)
				throw new ValidationError('Bitte mindestens ein Kind auswählen.');
			let done = 0;
			const skipped: string[] = [];
			for (const setId of setIds) {
				const set = await getSet(db(), teacherId, setId);
				if (!set) continue;
				const targetTimes = await suggestTargets(db(), teacherId, setId, studentIds, targetMode);
				if (Object.values(targetTimes).some((t) => t <= 0)) {
					skipped.push(set.name); // no tasks
					continue;
				}
				await assign(db(), teacherId, {
					setId,
					studentIds,
					modes: [...RUN_MODES],
					scenarios: cleanScenarios(strs(form, 'scenario')),
					targetTimes
				});
				done++;
			}
			return { done, kids: studentIds.length, skipped };
		});
	}
};
