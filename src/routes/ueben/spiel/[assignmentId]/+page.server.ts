import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db, kv, requireStudent } from '#lib/server/auth/guard.ts';
import { findResumable } from '#lib/server/services/runs.ts';
import { activeAssignmentsForChild } from '#lib/server/services/sets.ts';
import { getStudentSelf } from '#lib/server/services/students.ts';
import { parseRunMode } from '#lib/domain/modes.ts';
import { resolveSettings } from '#lib/domain/settings.ts';
import { isUuid } from '#lib/server/forms.ts';
import { SCENARIOS, parseGameScenario } from '#lib/domain/scenarios.ts';

/** Only prepares the start screen. The run itself is created by the "Los!" button. */
export const load: PageServerLoad = async (event) => {
	const studentId = requireStudent(event);
	const id = event.params.assignmentId;
	if (!isUuid(id)) error(404, 'Nicht gefunden');
	const [active, me] = await Promise.all([
		activeAssignmentsForChild(db(), studentId),
		getStudentSelf(db(), studentId)
	]);
	const a = active.find((x) => x.id === id);
	if (!a || !me) error(404, 'Diese Übung ist gerade nicht verfügbar.');

	const scenario =
		a.scenario === 'choice' ? parseGameScenario(event.url.searchParams.get('spiel')) : a.scenario;
	if (!scenario) redirect(303, '/ueben');
	const game = a.games[scenario];
	if (!game) error(404, 'Dieses Spiel ist gerade nicht verfügbar.');
	const requested = event.url.searchParams.get('mode');
	const mode = requested ? parseRunMode(requested) : (game.modes[0] ?? 'normal');
	if (!game.modes.includes(mode))
		error(409, 'Diese Bearbeitungsart ist für dich gerade nicht freigegeben.');
	if (mode === 'record' && !game.best) error(409, SCENARIOS[scenario].texts.recordLocked);
	if (a.items === 0) error(409, 'Dieses Set enthält noch keine Aufgaben.');

	const s = resolveSettings({ student: me.settings }).values;
	return {
		assignmentId: id,
		scenario,
		mode,
		setName: a.setName,
		items: a.items,
		targetTime: a.targetTime,
		best: game.best ? { durationMs: game.best.durationMs, at: game.best.at } : null,
		resumable: await findResumable(kv(), studentId, id, mode, Date.now(), scenario),
		kidSettings: { calm: s.calm, sound: s.sound, readAloud: s.readAloud }
	};
};
