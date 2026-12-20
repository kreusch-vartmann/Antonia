<script lang="ts">
	import Alien from './Alien.svelte';
	import Icon from '../Icon.svelte';
	import { ALIEN_POSES, POSE_LABEL, alienById, type AlienPose } from '#lib/domain/aliens.ts';
	import type { AwardKind } from '#lib/domain/scenarios.ts';

	interface Props {
		species: string;
		pose: string;
		/** Frame: bronze, silver, gold or blue with a stopwatch (best time). */
		kind: AwardKind;
		/** Width in px; fills the container when omitted. */
		size?: number;
		animate?: boolean;
		label?: boolean;
	}

	let { species, pose, kind, size, animate = false, label = false }: Props = $props();
	const p = $derived<AlienPose>(
		ALIEN_POSES.includes(pose as AlienPose) ? (pose as AlienPose) : 'wave'
	);
	const name = $derived(label ? `Foto: ${alienById(species).name} ${POSE_LABEL[p]}` : undefined);
</script>

<figure
	class="photo frame-{kind}"
	style:width={size ? `${size}px` : undefined}
	role={name ? 'img' : undefined}
	aria-label={name}
>
	<div class="sky">
		<div class="planet" aria-hidden="true"></div>
		<div class="alien"><Alien {species} pose={p} {animate} /></div>
	</div>
	{#if kind === 'record'}<span class="watch" aria-hidden="true"
			><Icon name="stopwatch" size={18} /></span
		>{/if}
</figure>

<style>
	.photo {
		position: relative;
		margin: 0;
		aspect-ratio: 4 / 3;
		padding: 7%;
		border-radius: 6%;
		box-shadow: 0 3px 8px #0003;
	}
	.frame-bronze {
		background: linear-gradient(135deg, #e3a873, #8d5528);
	}
	.frame-silver {
		background: linear-gradient(135deg, #eef1f4, #7d8792);
	}
	.frame-gold {
		background: linear-gradient(135deg, #fbe27a, #b07f08);
	}
	.frame-record {
		background: linear-gradient(135deg, #a9c8f2, #2f5fa8);
	}
	.sky {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: 4%;
		background:
			radial-gradient(circle at 20% 25%, #fff 0 1px, transparent 2px),
			radial-gradient(circle at 75% 15%, #fff 0 1px, transparent 2px),
			radial-gradient(circle at 60% 40%, #fff 0 1px, transparent 2px), #1f2a4d;
	}
	.planet {
		position: absolute;
		left: -10%;
		right: -10%;
		bottom: -55%;
		height: 80%;
		border-radius: 50%;
		background: #6aa354;
	}
	.alien {
		position: absolute;
		left: 30%;
		width: 40%;
		bottom: 12%;
	}
	.watch {
		position: absolute;
		top: 2%;
		right: 2%;
		background: #fff;
		color: #2f5fa8;
		border-radius: 50%;
		padding: 2px;
		display: flex;
	}
</style>
