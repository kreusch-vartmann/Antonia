import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireTeacher } from '#lib/server/auth/guard.ts';

export const load: PageServerLoad = async (event) => {
	requireTeacher(event);
	redirect(307, '/lehrkraft/auswertung');
};
