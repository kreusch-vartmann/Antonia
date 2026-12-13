<script lang="ts">
	import type { QuantityDisplay } from '#lib/domain/formats/types.ts';
	import { displaySettings, type DisplaySettings } from '#lib/domain/settings.ts';
	import DotField from './DotField.svelte';
	import DienesVisual from './DienesVisual.svelte';
	import FingerVisual from './FingerVisual.svelte';
	import DiceVisual from './DiceVisual.svelte';

	interface Props {
		n: number;
		display: QuantityDisplay;
		settings?: DisplaySettings;
		/** `small` is a preview for lists of the teacher. */
		size?: 'big' | 'small';
	}

	let { n, display, settings = displaySettings({}), size = 'big' }: Props = $props();

	/** Enlargement of the picture in the race, so that the structure is easy to see. */
	const scale = $derived.by(() => {
		if (size === 'small') return 1;
		if (display === 'fingers') return 1.8;
		if (display === 'dice') return 1.5;
		if (display === 'dots') return n <= 10 ? 1.7 : n <= 20 ? 1.5 : 1.3;
		return n < 10 ? 2.6 : n <= 20 ? 2 : 1.3;
	});
</script>

<div class="quantity {size}">
	{#if display === 'dots'}
		<DotField a={n} b={0} op="+" display={settings} {scale} />
	{:else if display === 'dienes'}
		<DienesVisual a={n} b={0} op="+" display={settings} groupFive {scale} />
	{:else if display === 'fingers'}
		<FingerVisual {n} {scale} />
	{:else}
		<DiceVisual {n} {scale} />
	{/if}
</div>

<style>
	.quantity {
		display: flex;
		justify-content: center;
		width: 100%;
		min-width: 0;
	}
	.quantity.small {
		height: 4.5rem;
		width: auto;
		align-items: center;
	}
	.quantity.small :global(svg),
	.quantity.small :global(img) {
		max-height: 4.5rem;
		width: auto;
	}
</style>
