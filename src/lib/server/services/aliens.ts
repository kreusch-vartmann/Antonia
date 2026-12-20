import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import {
	ALIENS,
	ALIEN_POSES,
	BASE_SPECIES,
	UNLOCK_STEP,
	decideSighting,
	type AlienPose,
	type Sighting
} from '#lib/domain/aliens.ts';
import type { AwardMeta } from '#lib/domain/scenarios.ts';
import { rng } from '#lib/domain/random.ts';
import { ValidationError } from './accounts';
import { studentAccess } from './access';
import { audit } from './audit';

const { trophy, student } = schema;

const asPose = (p: unknown): AlienPose =>
	ALIEN_POSES.includes(p as AlienPose) ? (p as AlienPose) : 'wave';

/** All photos of the rocket game of a child, oldest first. */
async function rocketPhotos(db: Db, studentId: string) {
	const rows = await db
		.select({
			id: trophy.id,
			kind: trophy.kind,
			meta: trophy.meta,
			setId: trophy.setId,
			setName: trophy.setName,
			earnedAt: trophy.earnedAt
		})
		.from(trophy)
		.where(and(eq(trophy.studentId, studentId), eq(trophy.scenario, 'rocket')))
		.orderBy(asc(trophy.earnedAt), asc(trophy.id));
	return rows.filter((r) => typeof r.meta.species === 'string');
}

async function available(db: Db, studentId: string): Promise<number> {
	const [s] = await db
		.select({ n: student.alienSpecies })
		.from(student)
		.where(eq(student.id, studentId));
	return Math.min(s?.n ?? BASE_SPECIES, ALIENS.length);
}

/** The alien of a successful launch (see decideSighting for the rule). */
export async function nextSighting(
	db: Db,
	studentId: string,
	setId: string,
	seed: number
): Promise<AwardMeta> {
	const history: Sighting[] = (await rocketPhotos(db, studentId)).map((r) => ({
		species: r.meta.species!,
		pose: asPose(r.meta.pose),
		isNew: r.meta.isNew === true,
		setId: r.setId
	}));
	const d = decideSighting({
		studentId,
		history,
		setId,
		available: await available(db, studentId),
		random: rng(seed ^ 0x5bd1e995)
	});
	return { species: d.species, pose: d.pose, isNew: d.isNew };
}

/** The album: every species the child can find, seen or not, with the number of photos. */
export async function alienAlbum(db: Db, studentId: string) {
	const photos = await rocketPhotos(db, studentId);
	const limit = await available(db, studentId);
	const seenIds = new Set(photos.filter((p) => p.meta.isNew).map((p) => p.meta.species!));
	const species = ALIENS.slice(0, limit).map((a) => ({
		id: a.id,
		name: a.name,
		seen: seenIds.has(a.id),
		photos: photos.filter((p) => p.meta.species === a.id).length
	}));
	return { available: limit, max: ALIENS.length, seen: seenIds.size, species };
}

/** All photos of one species (null: unknown species or not seen yet). */
export async function alienPhotos(db: Db, studentId: string, speciesId: string) {
	const a = ALIENS.find((x) => x.id === speciesId);
	if (!a) return null;
	const photos = (await rocketPhotos(db, studentId)).filter((p) => p.meta.species === a.id);
	if (photos.length === 0) return null;
	return {
		species: { id: a.id, name: a.name },
		photos: photos.reverse().map((p) => ({
			id: p.id,
			kind: p.kind,
			pose: asPose(p.meta.pose),
			isNew: p.meta.isNew === true,
			setName: p.setName,
			earnedAt: p.earnedAt
		}))
	};
}

/** The teacher unlocks 10 more species once the child has found all available ones. */
export async function unlockAliens(db: Db, teacherId: string, studentId: string) {
	if (!(await studentAccess(db, teacherId, studentId)))
		throw new ValidationError('Kind nicht gefunden.');
	const album = await alienAlbum(db, studentId);
	if (album.available >= ALIENS.length)
		throw new ValidationError('Es gibt keine weiteren Außerirdischen.');
	if (album.seen < album.available)
		throw new ValidationError('Das Kind hat noch nicht alle Außerirdischen entdeckt.');
	await db
		.update(student)
		.set({ alienSpecies: Math.min(album.available + UNLOCK_STEP, ALIENS.length) })
		.where(eq(student.id, studentId));
	await audit(db, teacherId, 'student.aliens.unlock', 'student', studentId);
}
