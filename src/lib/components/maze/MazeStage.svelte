<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import {
		AVATAR_COLOR,
		MAZE_WORLDS,
		allObstacles,
		corridors,
		exitPoint,
		walk,
		type Branch,
		type MazeLayout,
		type Pt
	} from '#lib/domain/maze.ts';
	import type { RunStatus } from '#lib/domain/run/engine.ts';

	interface Props {
		layout: MazeLayout;
		choices: Branch[];
		/** Obstacles already passed (= tasks solved). */
		done: number;
		/** Obstacles in front of the exit for repeated tasks. */
		repeats: number;
		status: RunStatus;
		/** Colour of the avatar (hex); the same in every world by default. */
		color?: string;
		calm?: boolean;
		/** Maximum height in percent of the screen height. */
		heightVh?: number;
		/** Whole labyrinth without moving (certificate). */
		picture?: boolean;
		/** The avatar stands in front of the next obstacle (or at the fork / the exit). */
		onarrive?: () => void;
	}

	let {
		layout,
		choices,
		done,
		repeats,
		status,
		color = AVATAR_COLOR,
		calm = false,
		heightVh = 42,
		picture = false,
		onarrive
	}: Props = $props();

	const world = $derived(MAZE_WORLDS[layout.world] ?? MAZE_WORLDS[0]);
	const way = $derived(walk(layout, choices, repeats));
	const target = $derived(done < way.stops.length ? way.stops[done] : way.end);
	const waitingAtFork = $derived(way.openFork !== null && done >= way.stops.length);
	const exit = $derived(exitPoint(layout, repeats));
	const lines = $derived(corridors(layout, repeats));
	const passed = $derived(new Set(way.obstacles.slice(0, done).map((o) => `${o.x},${o.y}`)));
	const wall = $derived(status === 'failed' ? (way.obstacles[done] ?? null) : null);
	const obstacles = $derived(
		allObstacles(layout, repeats).filter(
			(o) => !passed.has(`${o.x},${o.y}`) && !(wall && wall.x === o.x && wall.y === o.y)
		)
	);

	// ---- avatar movement along the way ----
	let at = 0;
	let pos = $state<Pt>({ x: 0, y: 0 });
	let raf = 0;
	let first = true;

	function pointOn(path: Pt[], dist: number): Pt {
		for (let i = 1; i < path.length; i++) {
			const a = path[i - 1];
			const b = path[i];
			const len = Math.hypot(b.x - a.x, b.y - a.y);
			if (dist <= len || i === path.length - 1) {
				const t = len === 0 ? 1 : Math.min(1, dist / len);
				return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
			}
			dist -= len;
		}
		return path[path.length - 1];
	}

	function moveTo(t: number, points: Pt[]) {
		cancelAnimationFrame(raf);
		if (first || picture || calm || t <= at) {
			first = false;
			at = t;
			pos = points[t];
			onarrive?.();
			return;
		}
		const path = points.slice(at, t + 1);
		let total = 0;
		for (let i = 1; i < path.length; i++)
			total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
		const duration = Math.min(1600, Math.max(350, (total / 7) * 1000));
		const start = performance.now();
		const step = (now: number) => {
			const p = Math.min(1, (now - start) / duration);
			pos = pointOn(path, p * total);
			if (p < 1) raf = requestAnimationFrame(step);
			else {
				at = t;
				onarrive?.();
			}
		};
		raf = requestAnimationFrame(step);
	}

	$effect(() => {
		const t = target;
		const points = way.points;
		untrack(() => moveTo(t, points));
	});
	onDestroy(() => {
		if (typeof window !== 'undefined') cancelAnimationFrame(raf);
	});

	// ---- camera ----
	const view = $derived.by(() => {
		if (picture) {
			const w = exit.x + 4;
			return { x: -2, w };
		}
		let w = 16;
		let x = pos.x - 5;
		if (waitingAtFork && way.openFork !== null) {
			const f = layout.forks[way.openFork];
			w = Math.max(16, f.merge.x - f.at.x + 5);
			x = f.at.x - 2;
		}
		x = Math.max(-2, Math.min(x, exit.x + 2 - w));
		return { x, w };
	});
	const h = $derived((view.w * 9) / 16);
	const fork = $derived(waitingAtFork && way.openFork !== null ? layout.forks[way.openFork] : null);
</script>

<div class="stage-box" class:picture style:--stage-vh={heightVh}>
	<svg
		viewBox="{view.x} {-h / 2} {view.w} {h}"
		preserveAspectRatio="xMidYMid meet"
		aria-hidden="true"
	>
		<rect x={view.x - 1} y={-h / 2 - 1} width={view.w + 2} height={h + 2} fill={world.wall} />
		{#each lines as line, i (i)}
			<polyline
				points={line.map((p) => `${p.x},${p.y}`).join(' ')}
				fill="none"
				stroke={world.edge}
				stroke-width="1.5"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
		{/each}
		{#each lines as line, i (i)}
			<polyline
				points={line.map((p) => `${p.x},${p.y}`).join(' ')}
				fill="none"
				stroke={world.floor}
				stroke-width="1.2"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
		{/each}
		{#if picture}
			<polyline
				points={way.points.map((p) => `${p.x},${p.y}`).join(' ')}
				fill="none"
				stroke={color}
				stroke-width="0.25"
				stroke-dasharray="0.4 0.3"
				stroke-linejoin="round"
			/>
		{/if}
		<!-- exit -->
		<g transform="translate({exit.x + 0.4} 0)">
			<rect x="-0.35" y="-0.7" width="0.9" height="1.4" rx="0.2" fill="#2e9e5b" />
			<circle cx="0.35" cy="0" r="0.08" fill="#fff" />
		</g>
		{#each obstacles as o (`${o.x},${o.y}`)}
			<g transform="translate({o.x} {o.y})">{@render obstacle(world.obstacle)}</g>
		{/each}
		{#if wall}
			<g transform="translate({wall.x} {wall.y})">
				<rect
					x="-0.5"
					y="-0.6"
					width="1"
					height="1.2"
					fill="#a8392e"
					stroke="#6b2119"
					stroke-width="0.06"
				/>
				<path
					d="M-0.5 -0.2 H0.5 M-0.5 0.2 H0.5 M0 -0.6 V-0.2 M-0.25 -0.2 V0.2 M0.25 -0.2 V0.2 M0 0.2 V0.6"
					stroke="#6b2119"
					stroke-width="0.05"
				/>
			</g>
		{/if}
		{#if fork && !calm}
			<g fill="#2f6fd6" opacity="0.85">
				<path d="M{fork.at.x} {fork.runs[0][0].y + 0.6} l-0.35 0.5 h0.7 Z" />
				<path d="M{fork.at.x} {fork.runs[1][0].y - 0.6} l-0.35 -0.5 h0.7 Z" />
			</g>
		{/if}
		<!-- avatar -->
		<g transform="translate({pos.x} {pos.y})" class:cheer={status === 'finished' && !calm}>
			<ellipse cy="0.45" rx="0.32" ry="0.08" fill="#0003" />
			<rect x="-0.24" y="-0.2" width="0.48" height="0.62" rx="0.2" fill={color} />
			<circle cy="-0.42" r="0.26" fill="#f2d2b0" stroke="#7a5a3a" stroke-width="0.03" />
			<circle cx="-0.08" cy="-0.45" r="0.035" fill="#1d2330" />
			<circle cx="0.08" cy="-0.45" r="0.035" fill="#1d2330" />
		</g>
	</svg>
</div>

{#snippet obstacle(kind: (typeof MAZE_WORLDS)[number]['obstacle'])}
	{#if kind === 'log'}
		<rect x="-0.45" y="-0.28" width="0.9" height="0.56" rx="0.26" fill="#9b6b3d" />
		<circle cx="0.3" r="0.18" fill="#d9b07a" stroke="#9b6b3d" stroke-width="0.05" />
	{:else if kind === 'ice'}
		<rect
			x="-0.4"
			y="-0.4"
			width="0.8"
			height="0.8"
			rx="0.12"
			fill="#c9ecfa"
			stroke="#6fb0d3"
			stroke-width="0.07"
		/>
		<path d="M-0.2 -0.2 L0.05 0.05" stroke="#fff" stroke-width="0.08" stroke-linecap="round" />
	{:else if kind === 'cactus'}
		<path
			d="M-0.12 0.45 V-0.35 a0.12 0.12 0 0 1 0.24 0 V0.45 Z M-0.12 0.05 H-0.32 V-0.15 M0.12 -0.05 H0.32 V-0.25"
			fill="#3f9b4a"
			stroke="#2c6e34"
			stroke-width="0.08"
			stroke-linejoin="round"
		/>
	{:else if kind === 'gate'}
		<path d="M-0.42 0.42 V-0.05 A0.42 0.42 0 0 1 0.42 -0.05 V0.42 Z" fill="#7d7468" />
		<path
			d="M-0.2 0.42 V-0.2 M0 0.42 V-0.35 M0.2 0.42 V-0.2"
			stroke="#3b362f"
			stroke-width="0.06"
		/>
	{:else}
		<path d="M-0.42 0.3 Q0 -0.65 0.42 0.3 Z" fill="#f4a6b8" stroke="#c76a83" stroke-width="0.06" />
		<path
			d="M0 0.3 V-0.2 M-0.2 0.3 L-0.08 -0.15 M0.2 0.3 L0.08 -0.15"
			stroke="#c76a83"
			stroke-width="0.04"
		/>
	{/if}
{/snippet}

<style>
	/* fixed 16:9 box, as wide as the height limit allows */
	.stage-box {
		--vh: 1vh;
		position: relative;
		width: min(100%, calc(var(--stage-vh, 42) * var(--vh) * 16 / 9));
		margin-inline: auto;
		border-radius: var(--radius, 1rem);
		overflow: hidden;
	}
	.stage-box.picture {
		width: 100%;
	}
	@supports (height: 1dvh) {
		.stage-box {
			--vh: 1dvh;
		}
	}
	.stage-box::before {
		content: '';
		display: block;
		padding-top: 56.25%;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.cheer {
		animation: cheer 0.5s ease-in-out 4 alternate;
	}
	@keyframes cheer {
		to {
			translate: 0 -0.3px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.cheer {
			animation: none;
		}
	}
</style>
