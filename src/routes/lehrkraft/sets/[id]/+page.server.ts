import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db, requireTeacher } from '#lib/server/auth/guard.ts';
import {
	assign,
	deleteUnusedTasks,
	getSet,
	getSetItems,
	listAssignmentsForSet,
	setItems,
	updateSet
} from '#lib/server/services/sets.ts';
import { listStudents } from '#lib/server/services/students.ts';
import { listGroups } from '#lib/server/services/groups.ts';
import { guarded, isUuid, str, strs } from '#lib/server/forms.ts';
import { DISPLAY_KEYS, layerFromForm } from '#lib/domain/settings.ts';
import { updatePreferences } from '#lib/server/services/preferences.ts';
import { cleanModes } from '#lib/domain/modes.ts';
import { cleanScenarios } from '#lib/domain/scenarios.ts';
import { formatOf } from '#lib/domain/formats/index.ts';
import { contentKind } from '#lib/domain/numberRange.ts';
import { inputCount } from '#lib/domain/timing.ts';
import { typicalInputMs } from '#lib/server/services/timing.ts';

export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	if (!isUuid(event.params.id)) error(404, 'Nicht gefunden');
	const set = await getSet(db(), teacherId, event.params.id);
	if (!set) error(404, 'Nicht gefunden');
	const students = await listStudents(db(), teacherId);
	const [items, assignments, groups, typical] = await Promise.all([
		getSetItems(db(), set.id),
		listAssignmentsForSet(db(), teacherId, set.id),
		listGroups(db(), teacherId),
		typicalInputMs(
			db(),
			teacherId,
			students.map((s) => s.id)
		)
	]);
	return {
		inputCount: inputCount(items.map((i) => i.task.content)),
		typical: Object.fromEntries(typical),
		set,
		kind: contentKind(items.map((i) => i.task.content)),
		items: items.map((i) => ({
			itemId: i.itemId,
			taskId: i.task.id,
			label: formatOf(i.task.content).label1(i.task.content),
			answer: i.task.content.format === 'arithmetic' ? i.task.content.answer : null,
			decompose: i.task.content.format === 'arithmetic' ? (i.task.content.decompose ?? null) : null,
			quantity:
				i.task.content.format === 'blitz'
					? { n: i.task.content.n, display: i.task.content.display }
					: null
		})),
		assignments,
		students,
		groups
	};
};

async function currentOrder(setId: string) {
	return (await getSetItems(db(), setId)).map((i) => i.task.id);
}

export const actions: Actions = {
	update: async (event) => {
		const teacherId = requireTeacher(event);
		const form = await event.request.formData();
		return guarded(async () => {
			const settings = layerFromForm(form);
			await updateSet(db(), teacherId, event.params.id, {
				name: str(form, 'name'),
				description: str(form, 'description'),
				settings
			});
			if (form.get('rememberDisplay') === 'on') {
				const display = Object.fromEntries(
					Object.entries(settings).filter(([k]) => (DISPLAY_KEYS as readonly string[]).includes(k))
				);
				await updatePreferences(db(), teacherId, { setDefaults: display });
			}
			return { saved: 'set' };
		});
	},
	move: async (event) => {
		const teacherId = requireTeacher(event);
		const form = await event.request.formData();
		const taskId = str(form, 'taskId');
		const dir = str(form, 'dir');
		const order = await currentOrder(event.params.id);
		const i = order.indexOf(taskId);
		if (i < 0) return;
		const j = dir === 'up' ? i - 1 : dir === 'down' ? i + 1 : dir === 'top' ? 0 : order.length - 1;
		if (j < 0 || j >= order.length || j === i) return;
		order.splice(i, 1);
		order.splice(j, 0, taskId);
		await setItems(db(), teacherId, event.params.id, order);
	},
	remove: async (event) => {
		const teacherId = requireTeacher(event);
		const taskId = str(await event.request.formData(), 'taskId');
		const order = (await currentOrder(event.params.id)).filter((t) => t !== taskId);
		await setItems(db(), teacherId, event.params.id, order);
		// tasks only live inside sets
		await deleteUnusedTasks(db(), teacherId, [taskId]);
	},
	shuffle: async (event) => {
		const teacherId = requireTeacher(event);
		const order = await currentOrder(event.params.id);
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		await setItems(db(), teacherId, event.params.id, order);
	},
	assign: async (event) => {
		const teacherId = requireTeacher(event);
		const form = await event.request.formData();
		return guarded(async () => {
			const studentIds = strs(form, 'studentId').filter(isUuid);
			// with "each" the target time is suggested per child and sent as t.<studentId>
			const targetTimes =
				str(form, 'targetMode') === 'each'
					? Object.fromEntries(
							studentIds.map((id) => [
								id,
								Math.max(0, Math.round(Number(str(form, `t.${id}`)) || 0))
							])
						)
					: undefined;
			await assign(db(), teacherId, {
				setId: event.params.id,
				studentIds,
				startsOn: str(form, 'startsOn') || null,
				endsOn: str(form, 'endsOn') || null,
				settings: layerFromForm(form),
				modes: cleanModes(strs(form, 'mode')),
				scenarios: cleanScenarios(strs(form, 'scenario')),
				targetTimes
			});
			return { saved: 'assign' };
		});
	}
};
