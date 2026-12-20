<script lang="ts">
	import Alien from './Alien.svelte';
	import { ALIEN_POSES, type AlienPose } from '#lib/domain/aliens.ts';
	import type { RunStatus } from '#lib/domain/run/engine.ts';

	interface Props {
		/** Own fuel 0–1 (already tweened by the caller). */
		fraction: number;
		/** Fuel of the ghost rocket ("Bestzeit jagen"), null = no ghost. */
		ghost?: number | null;
		/** "Gegen die Zeit": how far the cloud has come, 0–1; null = no cloud. */
		cloud?: number | null;
		status: RunStatus;
		/** The alien of this launch (only after a successful launch). */
		alien?: { species: string; pose: string } | null;
		calm?: boolean;
		/** Maximum height in percent of the screen height. */
		heightVh?: number;
	}

	let {
		fraction,
		ghost = null,
		cloud = null,
		status,
		alien = null,
		calm = false,
		heightVh = 42
	}: Props = $props();

	const uid = $props.id();
	const f = $derived(Math.min(1, Math.max(0, fraction)));
	const g = $derived(ghost === null ? null : Math.min(1, Math.max(0, ghost)));
	// the cloud moves in steps of a tenth, so it does not move all the time
	const cloudStep = $derived(cloud === null ? null : Math.min(1, Math.floor(cloud * 10) / 10));
	const cloudX = $derived(cloudStep === null ? 0 : 60 + 400 * cloudStep);
	const pose = $derived<AlienPose>(
		alien && ALIEN_POSES.includes(alien.pose as AlienPose) ? (alien.pose as AlienPose) : 'wave'
	);

	/** ground: tanking; liftoff: the rocket flies up; space: the planet with the alien. */
	let phase = $state<'ground' | 'liftoff' | 'space'>('ground');
	$effect(() => {
		if (status !== 'finished') {
			phase = 'ground';
			return;
		}
		if (calm) {
			phase = 'space';
			return;
		}
		phase = 'liftoff';
		const t = setTimeout(() => (phase = 'space'), 1800);
		return () => clearTimeout(t);
	});
</script>

<div class="stage-box" style:--stage-vh={heightVh}>
	<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet" class:calm aria-hidden="true">
		<defs>
			<clipPath id="tank-{uid}"><rect x="-22" y="250" width="44" height="200" rx="14" /></clipPath>
		</defs>
		{#if phase === 'space'}
			<rect width="1000" height="600" rx="30" fill="#1f2a4d" />
			{#if !calm}
				<g fill="#fff">
					{#each [[90, 80], [240, 160], [400, 60], [610, 130], [780, 70], [900, 190], [160, 300], [860, 330]] as [x, y] (`${x}:${y}`)}
						<circle cx={x} cy={y} r="3" />
					{/each}
				</g>
			{/if}
			<ellipse cx="500" cy="760" rx="640" ry="300" fill="#6aa354" />
			{#if alien}
				<g transform="translate(500 400) scale(1.7)">
					<Alien inline species={alien.species} {pose} animate={!calm} />
				</g>
			{/if}
			<g class="fly-by" class:still={calm}>
				<g transform="translate(0 110) rotate(90) scale(0.28)">{@render rocket(1, null)}</g>
			</g>
			{#if !calm}<rect class="flash" width="1000" height="600" fill="#fff" />{/if}
		{:else}
			<rect width="1000" height="600" rx="30" fill={calm ? '#e3e9ef' : '#bfe3fb'} />
			<rect y="520" width="1000" height="80" fill={calm ? '#cfd8c8' : '#8cc06b'} />
			<!-- fuel tank, it empties while the rocket fills up -->
			<rect
				x="120"
				y="400"
				width="160"
				height="110"
				rx="20"
				fill="#e9edf2"
				stroke="#4a5568"
				stroke-width="6"
			/>
			<rect x="140" y={420 + 70 * f} width="120" height={70 * (1 - f)} rx="8" fill="#f2b705" />
			<path d="M280 470 H445" stroke="#4a5568" stroke-width="12" fill="none" />
			{#if status === 'failed'}
				<!-- leak in the pipe -->
				<g fill="#f2b705">
					<path d="M360 478 q8 18 0 26 q-8 -8 0 -26 Z" />
					<path d="M380 478 q6 12 0 18 q-6 -6 0 -18 Z" />
					<ellipse cx="370" cy="522" rx="40" ry="7" />
				</g>
			{/if}
			<rect x="600" y="210" width="22" height="300" fill="#9aa3ad" />
			<path d="M600 260 H660 M600 330 H660 M600 400 H660" stroke="#9aa3ad" stroke-width="8" />
			<rect x="410" y="505" width="180" height="18" rx="4" fill="#6b7280" />
			{#if g !== null}
				<!-- the ghost rocket starts when it is full (CSS transform, so that Safari animates it) -->
				<g class="ghost" style:transform="translate(830px, {g >= 1 ? -700 : 150}px) scale(0.7)">
					{@render rocket(g, null)}
				</g>
			{/if}
			<g class="me" class:liftoff={phase === 'liftoff'} style:transform="translate(500px, 0px)">
				{@render rocket(f, `url(#tank-${uid})`)}
				{#if phase === 'liftoff'}
					<path d="M-34 472 Q0 600 34 472 Z" fill="#f2b705" />
					<path d="M-18 472 Q0 560 18 472 Z" fill="#ec6a5c" />
				{/if}
			</g>
			{#if cloudStep !== null}
				<g class="cloud" style:transform="translate({cloudX}px, 40px)">
					<g fill={calm ? '#9aa3ad' : '#7d8794'}>
						<circle cx="60" cy="70" r="45" />
						<circle cx="120" cy="50" r="58" />
						<circle cx="185" cy="75" r="42" />
						<rect x="30" y="70" width="190" height="45" rx="22" />
					</g>
					{#if status === 'timeUp'}
						<path
							d="M60 130 l-12 40 M110 130 l-12 40 M160 130 l-12 40 M200 130 l-12 40"
							stroke="#5aa7f0"
							stroke-width="7"
							stroke-linecap="round"
						/>
					{/if}
				</g>
			{/if}
		{/if}
	</svg>
</div>

{#snippet rocket(level: number, clip: string | null)}
	<path
		d="M0 140 C55 190 62 300 58 470 H-58 C-62 300 -55 190 0 140 Z"
		fill="#f4f6f9"
		stroke="#4a5568"
		stroke-width="6"
	/>
	<path
		d="M-58 400 L-110 490 L-58 470 Z M58 400 L110 490 L58 470 Z"
		fill="#ec6a5c"
		stroke="#4a5568"
		stroke-width="5"
	/>
	<circle cy="205" r="22" fill="#5aa7f0" stroke="#4a5568" stroke-width="5" />
	<rect
		x="-22"
		y="250"
		width="44"
		height="200"
		rx="14"
		fill="#e2e8f0"
		stroke="#4a5568"
		stroke-width="4"
	/>
	<rect
		x="-22"
		y={450 - 200 * level}
		width="44"
		height={200 * level}
		fill="#f2b705"
		clip-path={clip ?? undefined}
	/>
{/snippet}

<style>
	/* fixed 5:3 box, as in RaceTrack */
	.stage-box {
		--vh: 1vh;
		position: relative;
		width: min(100%, calc(var(--stage-vh, 42) * var(--vh) * 5 / 3));
		margin-inline: auto;
	}
	@supports (height: 1dvh) {
		.stage-box {
			--vh: 1dvh;
		}
	}
	.stage-box::before {
		content: '';
		display: block;
		padding-top: 60%;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.cloud {
		transition: transform 0.8s ease-in-out;
	}
	.ghost {
		opacity: 0.35;
		transition: transform 2s ease-in;
	}
	.liftoff {
		animation: liftoff 1.8s ease-in forwards;
	}
	@keyframes liftoff {
		from {
			transform: translate(500px, 0px);
		}
		to {
			transform: translate(500px, -700px);
		}
	}
	.fly-by {
		animation: fly 4s linear forwards;
	}
	.fly-by.still {
		animation: none;
		transform: translateX(780px);
	}
	@keyframes fly {
		from {
			transform: translateX(-150px);
		}
		to {
			transform: translateX(1150px);
		}
	}
	.flash {
		opacity: 0;
		animation: flash 0.5s ease-out 3s;
	}
	@keyframes flash {
		40% {
			opacity: 0.9;
		}
		to {
			opacity: 0;
		}
	}
	.calm .cloud,
	.calm .ghost {
		transition: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.cloud,
		.ghost {
			transition: none;
		}
		.liftoff,
		.fly-by,
		.flash {
			animation: none;
		}
	}
</style>
