<script lang="ts">
	import QuantityVisual from './visual/QuantityVisual.svelte';
	import type { BlitzContent, QuantityDisplay } from '#lib/domain/formats/types.ts';
	import { DISPLAY_ORDER, QUANTITY_LABEL, displaysFor } from '#lib/domain/quantity.ts';

	let { content }: { content?: BlitzContent } = $props();

	// svelte-ignore state_referenced_locally
	let n = $state<number | null>(content?.n ?? null);
	// svelte-ignore state_referenced_locally
	let display = $state<QuantityDisplay>(content?.display ?? 'dots');

	const fitting = $derived(n === null ? DISPLAY_ORDER : displaysFor(n));
	$effect(() => {
		if (n !== null && fitting.length > 0 && !fitting.includes(display)) display = fitting[0];
	});
</script>

<div class="card stack">
	<input type="hidden" name="format" value="blitz" />
	<div class="grid-2">
		<label class="field">
			<span>Menge (1 bis 100)</span>
			<input name="n" type="number" min="1" max="100" bind:value={n} required />
		</label>
		<label class="field">
			<span>Darstellung</span>
			<select name="display" bind:value={display}>
				{#each fitting as d (d)}
					<option value={d}>{QUANTITY_LABEL[d]}</option>
				{/each}
			</select>
		</label>
	</div>
	{#if n !== null && fitting.includes(display)}
		<QuantityVisual {n} {display} />
	{/if}
</div>
