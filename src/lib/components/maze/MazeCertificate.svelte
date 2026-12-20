<script lang="ts">
	import MazeStage from './MazeStage.svelte';
	import AwardBadge from '../game/AwardBadge.svelte';
	import {
		AVATAR_COLOR,
		MAZE_WORLDS,
		buildMaze,
		shortChoices,
		type Branch
	} from '#lib/domain/maze.ts';
	import { SCENARIOS, type AwardKind } from '#lib/domain/scenarios.ts';

	interface Props {
		seed: number;
		world: number;
		n: number;
		/** The way the child took (missing forks: the short way). */
		choices?: Branch[];
		kind: AwardKind;
		/** Width in px; fills the container when omitted. */
		size?: number;
		/** Colour of the way on the picture (hex). */
		color?: string;
		label?: boolean;
	}

	let {
		seed,
		world,
		n,
		choices = [],
		kind,
		size,
		color = AVATAR_COLOR,
		label = false
	}: Props = $props();

	const layout = $derived(buildMaze(seed, world, n));
	const way = $derived(layout.forks.map((f, i) => choices[i] ?? shortChoices(layout)[i]));
	const name = $derived(label ? SCENARIOS.maze.texts.awardLabel(kind) : undefined);
</script>

<figure
	class="cert"
	style:width={size ? `${size}px` : undefined}
	role={name ? 'img' : undefined}
	aria-label={name}
>
	<p class="title" aria-hidden="true">Urkunde</p>
	<div class="pic">
		<MazeStage
			{layout}
			choices={way}
			done={Number.MAX_SAFE_INTEGER}
			repeats={0}
			status="finished"
			{color}
			calm
			picture
		/>
	</div>
	<p class="world" aria-hidden="true">{MAZE_WORLDS[layout.world].label}</p>
	<span class="seal"><AwardBadge scenario="maze" {kind} /></span>
</figure>

<style>
	.cert {
		position: relative;
		margin: 0;
		padding: 8% 7% 12%;
		background: #fffdf5;
		border: 3px double #b89868;
		border-radius: 6px;
		box-shadow: 0 3px 8px #0002;
		text-align: center;
	}
	.title {
		margin: 0 0 4%;
		font-weight: 800;
		letter-spacing: 0.08em;
		color: #6b4f2a;
	}
	.world {
		margin: 4% 0 0;
		font-size: 0.8em;
		color: #6b4f2a;
	}
	.pic {
		border-radius: 4px;
		overflow: hidden;
	}
	.seal {
		position: absolute;
		right: 4%;
		bottom: 3%;
		width: 26%;
	}
</style>
