import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db, requireStudent } from '#lib/server/auth/guard.ts';
import { alienPhotos } from '#lib/server/services/aliens.ts';

export const load: PageServerLoad = async (event) => {
	const studentId = requireStudent(event);
	const data = await alienPhotos(db(), studentId, event.params.species);
	if (!data) error(404, 'Diesen Außerirdischen hast du noch nicht gesehen.');
	return data;
};
