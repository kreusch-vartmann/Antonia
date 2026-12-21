import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** Old address of the race page; the game page now lives under /ueben/spiel. */
export const GET: RequestHandler = ({ params, url }) => {
	redirect(307, `/ueben/spiel/${params.assignmentId}${url.search}`);
};
