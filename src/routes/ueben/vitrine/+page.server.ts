import type { PageServerLoad } from './$types';
import { db, requireStudent } from '#lib/server/auth/guard.ts';
import { listTrophies } from '#lib/server/services/trophies.ts';
import { alienAlbum } from '#lib/server/services/aliens.ts';

export const load: PageServerLoad = async (event) => {
	const id = requireStudent(event);
	const [trophies, album] = await Promise.all([listTrophies(db(), id), alienAlbum(db(), id)]);
	return { trophies, album };
};
