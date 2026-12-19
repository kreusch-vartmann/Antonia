<script lang="ts">
	import RunEvents from '#lib/components/RunEvents.svelte';
	import { MODE_LABEL } from '#lib/domain/modes.ts';
	import { fullName } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Durchgänge – Antonia</title></svelte:head>

<p><a href="/lehrkraft/zuweisungen">← Zuweisungen</a></p>
<h1>{data.setName} – {fullName(data.student)}</h1>
<p class="muted">
	{data.mode ? MODE_LABEL[data.mode] : 'Alle Rennarten'} · {data.runs.length}
	{data.runs.length === 1 ? 'Durchgang' : 'Durchgänge'} (neuester zuerst)
</p>

{#if data.runs.length === 0}
	<p class="muted">Noch keine Durchgänge.</p>
{:else}
	{#each data.runs as x (x.run.id)}
		<section class="card stack">
			<RunEvents run={x.run} events={x.events} />
			<p class="no-print">
				<a class="btn small" href="/lehrkraft/auswertung/lauf/{x.run.id}">Einzelansicht</a>
			</p>
		</section>
	{/each}
{/if}

<style>
	section {
		margin-top: var(--space-6);
	}
</style>
