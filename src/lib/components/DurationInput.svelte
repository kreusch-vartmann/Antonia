<script lang="ts">
	interface Props {
		/** Seconds. */
		value: number;
		onchange: (seconds: number) => void;
		/** Prefix for the labels, e.g. the child's name. */
		label: string;
	}

	let { value, onchange, label }: Props = $props();
	const minutes = $derived(Math.floor(value / 60));
	const secs = $derived(value % 60);
	const num = (e: Event) =>
		Math.max(0, Math.floor(Number((e.currentTarget as HTMLInputElement).value) || 0));
</script>

<span class="duration">
	<label class="unit">
		<input
			type="number"
			min="0"
			max="120"
			value={minutes}
			aria-label="{label}: Minuten"
			oninput={(e) => onchange(num(e) * 60 + secs)}
		/>
		Min
	</label>
	<label class="unit">
		<input
			type="number"
			min="0"
			max="59"
			value={secs}
			aria-label="{label}: Sekunden"
			oninput={(e) => onchange(minutes * 60 + Math.min(59, num(e)))}
		/>
		Sek
	</label>
</span>

<style>
	.duration {
		display: inline-flex;
		gap: var(--space-2);
	}
	.unit {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.unit input {
		width: 4.5rem;
	}
</style>
