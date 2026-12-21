<script lang="ts">
	import { enhance } from '$app/forms';
	import GroupPicker from '#lib/components/GroupPicker.svelte';
	import ScenarioPicker from '#lib/components/ScenarioPicker.svelte';
	import { sectionsByClass } from '#lib/domain/groups.ts';
	import type { AssignScenario } from '#lib/domain/scenarios.ts';
	import { fullName } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let selectedStudents = $state<string[]>([]);
	let scenarios = $state<AssignScenario[]>(['race']);
	const sections = $derived(sectionsByClass(data.students, data.groups));
</script>

<svelte:head><title>Sets zuweisen – Antonia</title></svelte:head>

<p><a href="/lehrkraft/sets">← Aufgabensets</a></p>
<h1>Sets zuweisen</h1>

<ul class="stack">
	{#each data.sets as s (s.id)}
		<li><strong>{s.name}</strong> · {s.tasks} Aufgaben · {s.inputs} Eingaben</li>
	{/each}
</ul>
<p class="muted small">
	Es gelten die Einstellungen der Sets. Alle Bearbeitungsarten der gewählten Spiele werden
	freigegeben (im Labyrinth nur „Normal“ und „Fehlerfrei“), die Zielzeit für „Gegen die Zeit“ wird
	nach der typischen Zeit pro Eingabe vorgeschlagen. Zum Anpassen danach die Zuweisung auf der Seite
	„Zuweisungen“ öffnen.
</p>

{#if data.students.length === 0}
	<p class="muted">Lege zuerst <a href="/lehrkraft/kinder/neu">Kinder</a> an.</p>
{:else}
	<form
		method="POST"
		action="?/assign"
		use:enhance={() =>
			async ({ result, update }) => {
				await update();
				if (result.type === 'success') selectedStudents = [];
			}}
		class="stack"
	>
		{#each data.sets as s (s.id)}<input type="hidden" name="set" value={s.id} />{/each}
		<ScenarioPicker bind:selected={scenarios} />
		<h2>Für wen?</h2>
		<GroupPicker groups={data.groups} bind:selected={selectedStudents} />
		{#each sections as sec (sec.key)}
			<div class="class-block">
				{#if sec.name}<strong class="class-title">{sec.name}</strong>{/if}
				<div class="row">
					{#each sec.students as s (s.id)}
						<label class="row"
							><input type="checkbox" name="studentId" value={s.id} bind:group={selectedStudents} />
							{fullName(s)}</label
						>
					{/each}
				</div>
			</div>
		{/each}
		{#if selectedStudents.length >= 2}
			<fieldset class="targetmode">
				<legend>Zielzeit bei „Gegen die Zeit“</legend>
				<label class="row"
					><input type="radio" name="targetMode" value="each" checked /> für jedes Kind einzeln (nach
					seiner typischen Zeit)</label
				>
				<label class="row"
					><input type="radio" name="targetMode" value="same" /> für alle gleich (Durchschnitt der ausgewählten
					Kinder)</label
				>
			</fieldset>
		{/if}
		{#if form && 'error' in form && form.error}<p class="error" role="alert">{form.error}</p>{/if}
		{#if form && 'done' in form && form.done !== undefined}
			<p class="success" role="status">
				{form.done}
				{form.done === 1 ? 'Set' : 'Sets'} an {form.kids}
				{form.kids === 1 ? 'Kind' : 'Kindern'} zugewiesen.
				{#if form.skipped && form.skipped.length > 0}
					Übersprungen (keine Aufgaben): {form.skipped.join(', ')}.
				{/if}
				<a href="/lehrkraft/zuweisungen">Zu den Zuweisungen</a>
			</p>
		{/if}
		<div>
			<button
				class="btn btn-primary"
				disabled={selectedStudents.length === 0 || scenarios.length === 0}>Zuweisen</button
			>
		</div>
	</form>
{/if}

<style>
	.class-block {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.targetmode {
		border: 1px solid var(--color-border);
		border-radius: 0.6rem;
		padding: var(--space-3);
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.targetmode legend {
		font-weight: 700;
		padding: 0 var(--space-2);
	}
</style>
