<script lang="ts">
	import { DICE_PIPS } from '#lib/domain/quantity.ts';

	let { n, scale = 1 }: { n: number; scale?: number } = $props();

	const pips = $derived(DICE_PIPS[n] ?? []);
</script>

<div class="visual">
	<svg
		viewBox="0 0 100 100"
		width={Math.round(160 * scale)}
		height={Math.round(160 * scale)}
		style:max-width={scale > 1 ? '100%' : undefined}
		class="dice"
		role="img"
		aria-label="Würfelbild"
	>
		<rect x="3" y="3" width="94" height="94" rx="16" fill="#fff" stroke="#444" stroke-width="3" />
		{#each pips as [c, r] (c + '-' + r)}
			<circle cx={22 + c * 28} cy={22 + r * 28} r="9" fill="#1d1d1d" />
		{/each}
	</svg>
</div>

<style>
	.visual {
		flex: 1 1 100%;
		min-width: 0;
		display: flex;
		justify-content: center;
	}
	svg {
		display: block;
		flex: none;
		max-width: min(14rem, 100%);
		height: auto;
		max-height: 40vh;
		max-height: 40dvh;
	}
</style>
