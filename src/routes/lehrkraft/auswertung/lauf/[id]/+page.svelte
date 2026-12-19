<script lang="ts">
	import RunEvents from '#lib/components/RunEvents.svelte';
	import { SETTING_META, formatSettingValue, type SettingKey } from '#lib/domain/settings.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const r = $derived(data.run);
	const settingKeys = $derived(
		Object.keys(r.settings).filter((k) => k in SETTING_META) as SettingKey[]
	);
</script>

<svelte:head><title>Rennen – Antonia</title></svelte:head>

<p><a href="/lehrkraft/kinder/{data.studentId}/auswertung">← Auswertung {data.studentName}</a></p>
<h1>{data.setName} – {data.studentName}</h1>

<RunEvents run={r} events={data.events} />

<details class="card settings">
	<summary>Einstellungen in diesem Rennen</summary>
	<ul>
		{#each settingKeys as k (k)}
			<li>{SETTING_META[k].label}: {formatSettingValue(k, r.settings[k])}</li>
		{/each}
	</ul>
</details>

<style>
	.settings {
		margin-top: var(--space-6);
	}
</style>
