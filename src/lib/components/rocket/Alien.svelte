<script lang="ts">
	import { POSE_LABEL, alienById, type AlienPose } from '#lib/domain/aliens.ts';

	interface Props {
		species: string;
		pose?: AlienPose;
		/** Width in px; fills the container when omitted. */
		size?: number;
		/** Not seen yet: only the outline. */
		silhouette?: boolean;
		/** Move (wave, jump …); only after a launch and never in the calm mode. */
		animate?: boolean;
		/** Accessible name; decorative when omitted. */
		label?: string;
		/** Render as <g> inside another SVG (alien centred at 0,0, about 100 units high). */
		inline?: boolean;
	}

	let {
		species,
		pose = 'wave',
		size,
		silhouette = false,
		animate = false,
		label,
		inline = false
	}: Props = $props();

	const a = $derived(alienById(species));
	const fill = $derived(silhouette ? '#59616e' : a.color);
	const dark = $derived(silhouette ? '#59616e' : a.dark);
	/** Arm angles in degrees: 0 = hanging down, 180 = straight up, negative = in front of the body. */
	const ARMS: Record<AlienPose, [number, number]> = {
		wave: [25, 150],
		cheer: [150, 150],
		clap: [-50, -50],
		jump: [130, 130],
		backflip: [165, 165]
	};
	const arms = $derived(ARMS[pose]);
	const EYES: Record<1 | 2 | 3, [number, number, number][]> = {
		1: [[0, -10, 9]],
		2: [
			[-10, -10, 7],
			[10, -10, 7]
		],
		3: [
			[-14, -8, 5.5],
			[0, -17, 5.5],
			[14, -8, 5.5]
		]
	};
	const body = $derived.by(() => {
		if (pose === 'backflip') return 'translate(0 -10) rotate(-35)';
		if (pose === 'jump') return 'translate(0 -8)';
		return '';
	});
</script>

{#if inline}
	<g class="alien pose-{pose}" class:animate class:silhouette>{@render figure()}</g>
{:else}
	<svg
		viewBox="-50 -58 100 108"
		style:width={size ? `${size}px` : '100%'}
		class="alien pose-{pose}"
		class:animate
		class:silhouette
		role={label ? 'img' : undefined}
		aria-label={label
			? silhouette
				? 'Noch nicht entdeckt'
				: `${a.name} ${POSE_LABEL[pose]}`
			: undefined}
		aria-hidden={label ? undefined : 'true'}
	>
		{@render figure()}
	</svg>
{/if}

{#snippet figure()}
	<g class="whole"
		><g transform={body}>
			<!-- legs -->
			<rect x="-15" y="24" width="9" height="18" rx="4" fill={dark} />
			<rect x="6" y="24" width="9" height="18" rx="4" fill={dark} />
			<!-- antennae -->
			{#if a.antennae === 1}
				<path d="M0 -28 L0 -44" stroke={dark} stroke-width="3" />
				<circle cy="-46" r="4" fill={dark} />
			{:else if a.antennae === 2}
				<path d="M-9 -26 L-16 -42 M9 -26 L16 -42" stroke={dark} stroke-width="3" />
				<circle cx="-16" cy="-44" r="4" fill={dark} />
				<circle cx="16" cy="-44" r="4" fill={dark} />
			{/if}
			{#if a.feature === 'ears'}
				<ellipse cx="-27" cy="-14" rx="7" ry="11" fill={dark} />
				<ellipse cx="27" cy="-14" rx="7" ry="11" fill={dark} />
			{:else if a.feature === 'horn'}
				<path d="M-6 -27 L0 -40 L6 -27 Z" fill={dark} />
			{/if}
			<!-- body -->
			{#if a.body === 'round'}
				<ellipse rx="28" ry="30" {fill} />
			{:else if a.body === 'tall'}
				<rect x="-20" y="-34" width="40" height="66" rx="18" {fill} />
			{:else if a.body === 'blob'}
				<path
					d="M-30 20 C-34 -10 -20 -32 0 -32 C20 -32 34 -10 30 20 C26 34 -26 34 -30 20 Z"
					{fill}
				/>
			{:else if a.body === 'square'}
				<rect x="-27" y="-28" width="54" height="56" rx="10" {fill} />
			{:else}
				<path
					d="M0 -32 C14 -32 18 -16 16 -6 C30 4 30 32 0 32 C-30 32 -30 4 -16 -6 C-18 -16 -14 -32 0 -32 Z"
					{fill}
				/>
			{/if}
			<!-- arms (in front of the body, so that clapping hands are visible) -->
			<g transform="translate(-22 0) rotate({arms[0]})"
				><g class="arm left"
					><path d="M0 0 L0 22" stroke={dark} stroke-width="7" stroke-linecap="round" /><circle
						cy="24"
						r="5"
						{fill}
					/></g
				></g
			>
			<g transform="translate(22 0) rotate({-arms[1]})"
				><g class="arm right"
					><path d="M0 0 L0 22" stroke={dark} stroke-width="7" stroke-linecap="round" /><circle
						cy="24"
						r="5"
						{fill}
					/></g
				></g
			>
			{#if !silhouette}
				{#if a.feature === 'spots'}
					<g fill={dark} opacity="0.35">
						<circle cx="-14" cy="14" r="4" /><circle cx="12" cy="18" r="3" /><circle
							cx="16"
							cy="2"
							r="3.5"
						/>
					</g>
				{:else if a.feature === 'stripes'}
					<path
						d="M-22 10 H22 M-20 18 H20"
						stroke={dark}
						stroke-width="3"
						opacity="0.35"
						stroke-linecap="round"
					/>
				{/if}
				{#each EYES[a.eyes] as [x, y, r] (`${x}:${y}`)}
					<circle cx={x} cy={y} {r} fill="#fff" stroke={dark} stroke-width="1.5" />
					<circle cx={x + r * 0.2} cy={y + r * 0.15} r={r * 0.45} fill="#1d2330" />
				{/each}
				<path
					d="M-10 6 Q0 15 10 6"
					fill="none"
					stroke="#1d2330"
					stroke-width="3"
					stroke-linecap="round"
				/>
			{/if}
		</g></g
	>
{/snippet}

<style>
	.alien {
		display: block;
		overflow: visible;
	}
	.silhouette {
		opacity: 0.45;
	}
	.arm,
	.whole {
		transform-box: fill-box;
	}
	.arm {
		transform-origin: 50% 0%;
	}
	.whole {
		transform-origin: 50% 100%;
	}
	.animate.pose-wave .arm.right {
		animation: wave 0.6s ease-in-out infinite alternate;
	}
	.animate.pose-clap .arm {
		animation: clap 0.35s ease-in-out infinite alternate;
	}
	.animate.pose-cheer .whole,
	.animate.pose-jump .whole {
		animation: hop 0.5s ease-in-out infinite alternate;
	}
	.animate.pose-backflip .whole {
		transform-origin: 50% 50%;
		animation: flip 1.4s ease-in-out infinite;
	}
	@keyframes wave {
		to {
			transform: rotate(-35deg);
		}
	}
	@keyframes clap {
		to {
			transform: rotate(-20deg);
		}
	}
	@keyframes hop {
		to {
			transform: translateY(-10%);
		}
	}
	@keyframes flip {
		to {
			transform: rotate(-360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.animate .arm,
		.animate .whole {
			animation: none !important;
		}
	}
</style>
