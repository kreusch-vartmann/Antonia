<script lang="ts">
	import RaceCar from '../race/RaceCar.svelte';
	import { scenarioLabel, type AssignScenario } from '#lib/domain/scenarios.ts';

	interface Props {
		scenario: AssignScenario;
		/** Width in px. */
		size?: number;
		/** Give the icon an accessible name (the name of the game). */
		label?: boolean;
	}

	let { scenario, size = 40, label = false }: Props = $props();
	const name = $derived(label ? scenarioLabel(scenario) : undefined);
</script>

{#if scenario === 'race'}
	<!-- the blue racer from the garage -->
	<RaceCar model="racer" color="blue" {size} label={name} />
{:else}
	<svg
		viewBox="0 0 40 40"
		width={size}
		height={size}
		role={name ? 'img' : undefined}
		aria-label={name}
		aria-hidden={name ? undefined : 'true'}
		class="sc-icon"
	>
		{#if scenario === 'rocket'}
			<path
				d="M20 3 C28 9 29 20 26 29 H14 C11 20 12 9 20 3 Z"
				fill="#e9edf2"
				stroke="#4a5568"
				stroke-width="2"
			/>
			<circle cx="20" cy="15" r="4" fill="#5aa7f0" stroke="#4a5568" stroke-width="1.5" />
			<path
				d="M14 22 L8 31 L14 29 Z M26 22 L32 31 L26 29 Z"
				fill="#ec6a5c"
				stroke="#4a5568"
				stroke-width="1.5"
			/>
			<path d="M16 30 L20 38 L24 30 Z" fill="#f2b705" />
		{:else if scenario === 'maze'}
			<rect x="3" y="3" width="34" height="34" rx="5" fill="#6aa354" />
			<path
				d="M8 20 H16 V10 H30 M16 20 V30 H30 V20 H22"
				fill="none"
				stroke="#eef6df"
				stroke-width="4"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<circle cx="8" cy="20" r="3.2" fill="#2f6fd6" />
		{:else}
			<!-- the child chooses: three small coloured tiles and a question mark -->
			<rect
				x="3"
				y="3"
				width="34"
				height="34"
				rx="8"
				fill="#fff3d6"
				stroke="#e0b84c"
				stroke-width="2"
			/>
			<text x="20" y="28" text-anchor="middle" font-size="22" font-weight="800" fill="#7a4d00"
				>?</text
			>
		{/if}
	</svg>
{/if}

<style>
	.sc-icon {
		display: inline-block;
		flex: none;
	}
</style>
