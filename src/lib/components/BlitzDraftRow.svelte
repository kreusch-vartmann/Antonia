<script lang="ts" module>
	import type { QuantityDisplay } from '#lib/domain/formats/types.ts';

	/** A quick recognition draft; a blank row has no quantity yet. */
	export interface BlitzDraftInit {
		n: number | null;
		display: QuantityDisplay;
	}
</script>

<script lang="ts">
	import QuantityVisual from './visual/QuantityVisual.svelte';
	import {
		DISPLAY_ORDER,
		QUANTITY_LABEL,
		QUANTITY_MAX,
		displaysFor
	} from '#lib/domain/quantity.ts';

	interface Props {
		index: number;
		draft: BlitzDraftInit;
		onstate?: (index: number, state: { include: boolean; problem: boolean }) => void;
		onremove?: () => void;
		/** Adds a row with the same quantity and the next display that is not used yet. */
		oncopy?: (n: number, display: QuantityDisplay) => void;
	}

	let { index, draft, onstate, onremove, oncopy }: Props = $props();

	let include = $state(true);
	// svelte-ignore state_referenced_locally
	let n = $state<number | null>(draft.n);
	// svelte-ignore state_referenced_locally
	let display = $state<QuantityDisplay>(draft.display);
	let notice = $state('');

	const valid = $derived(n !== null && Number.isInteger(n) && displaysFor(n).length > 0);
	const fitting = $derived(valid ? displaysFor(n as number) : DISPLAY_ORDER);
	const blank = $derived(n === null);
	const problem = $derived(include && !blank && !valid);

	// a quantity that the chosen display cannot show: switch to the first fitting one
	$effect(() => {
		if (valid && !fitting.includes(display)) {
			const old = display;
			display = fitting[0];
			notice = `${QUANTITY_LABEL[old]} geht nur bis ${QUANTITY_MAX[old]} – jetzt ${QUANTITY_LABEL[display]}.`;
		}
	});

	$effect(() => {
		onstate?.(index, { include: include && !blank, problem });
	});

	const f = (k: string) => `d.${index}.${k}`;
</script>

<tr class:bad={problem} class:off={!include}>
	<td>
		<input
			type="checkbox"
			name={f('include')}
			bind:checked={include}
			aria-label="Aufgabe {index + 1} übernehmen"
		/>
		<input type="hidden" name={f('format')} value="blitz" />
	</td>
	<td>
		<input
			class="n"
			name={f('n')}
			type="number"
			min="1"
			max="100"
			bind:value={n}
			oninput={() => (notice = '')}
			aria-label="Menge"
			aria-invalid={problem}
		/>
	</td>
	<td>
		<select name={f('display')} bind:value={display} aria-label="Darstellung">
			{#each fitting as d (d)}
				<option value={d}>{QUANTITY_LABEL[d]}</option>
			{/each}
		</select>
		{#if notice}<span class="muted small" role="status">{notice}</span>{/if}
	</td>
	<td class="pic">
		{#if valid && fitting.includes(display)}
			<QuantityVisual n={n as number} {display} size="small" />
		{/if}
	</td>
	{#if oncopy || onremove}
		<td>
			<div class="row">
				{#if oncopy}
					<button
						type="button"
						class="btn small"
						disabled={!valid}
						onclick={() => oncopy?.(n as number, display)}
						aria-label="Menge mit anderer Darstellung kopieren">Kopieren</button
					>
				{/if}
				{#if onremove}
					<button
						type="button"
						class="btn small btn-danger"
						onclick={onremove}
						aria-label="Zeile entfernen">✕</button
					>
				{/if}
			</div>
		</td>
	{/if}
</tr>

<style>
	input.n {
		width: 5.5rem;
	}
	td select {
		width: auto;
	}
	.pic {
		min-width: 6rem;
	}
	tr.bad input.n[aria-invalid='true'] {
		border-color: #c0392b;
		background: #fdecea;
	}
	tr.off {
		opacity: 0.5;
	}
</style>
