<script lang="ts">
	import { enhance } from '$app/forms';
	import { date } from '#lib/format.ts';
	import type { PeriodChoice, ResolvedPeriod } from '#lib/domain/period.ts';

	interface Props {
		choice: PeriodChoice;
		period: ResolvedPeriod;
		error?: string;
	}

	let { choice, period, error }: Props = $props();
	// svelte-ignore state_referenced_locally
	let kind = $state(choice.kind);
	// svelte-ignore state_referenced_locally
	let untilToday = $state(choice.kind === 'range' ? choice.to === 'today' : true);
</script>

<form
	method="POST"
	action="?/period"
	use:enhance={() =>
		async ({ update }) =>
			update({ reset: false })}
	class="row period no-print"
>
	<label class="field">
		<span>Zeitraum</span>
		<select name="kind" bind:value={kind}>
			<option value="last7">letzte 7 Tage</option>
			<option value="last14">letzte 14 Tage</option>
			<option value="range">frei wählen …</option>
		</select>
	</label>
	{#if kind === 'range'}
		<label class="field">
			<span>Von</span>
			<input type="date" name="from" required value={period.from} />
		</label>
		<label class="field">
			<span>Bis</span>
			<input type="date" name="to" disabled={untilToday} value={period.to} />
		</label>
		<label class="row today"
			><input type="checkbox" name="untilToday" bind:checked={untilToday} /> bis heute</label
		>
	{/if}
	<button class="btn">Anwenden</button>
</form>
{#if error}<p class="error" role="alert">{error}</p>{/if}
<p class="muted small no-print">
	{date(period.from)} – {date(period.to)}{choice.kind === 'range' && choice.to === 'today'
		? ' (bis heute)'
		: ''}. Gilt für die Übersicht und den Lernstand, bis du etwas anderes wählst.
</p>

<style>
	.period {
		align-items: end;
	}
	.period .field {
		width: auto;
	}
	.today {
		min-height: 2.75rem;
	}
</style>
