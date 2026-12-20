import { and, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import { MAZE_WORLDS, newMazeSeed } from '#lib/domain/maze.ts';
import { randomSeed } from '#lib/domain/random.ts';

const { studentMaze } = schema;

/**
 * The labyrinth of a child with a set. The first time it is created in the next world (the
 * worlds take turns). When a world comes again, the short way lies on the other side at two forks
 * or more than in the child's last labyrinth of that world. Afterwards it stays the same, also
 * when the set is changed.
 */
export async function mazeFor(
	db: Db,
	studentId: string,
	setId: string
): Promise<{ seed: number; world: number }> {
	const find = async () => {
		const [row] = await db
			.select({ seed: studentMaze.seed, world: studentMaze.world })
			.from(studentMaze)
			.where(and(eq(studentMaze.studentId, studentId), eq(studentMaze.setId, setId)));
		return row ?? null;
	};
	const found = await find();
	if (found) return found;
	const [{ n }] = await db
		.select({ n: sql<number>`count(*)::int` })
		.from(studentMaze)
		.where(eq(studentMaze.studentId, studentId));
	const world = n % MAZE_WORLDS.length;
	const [previous] = await db
		.select({ seed: studentMaze.seed })
		.from(studentMaze)
		.where(and(eq(studentMaze.studentId, studentId), eq(studentMaze.world, world)))
		.orderBy(desc(studentMaze.createdAt))
		.limit(1);
	await db
		.insert(studentMaze)
		.values({ studentId, setId, seed: newMazeSeed(previous?.seed ?? null, randomSeed), world })
		.onConflictDoNothing();
	return (await find())!;
}
