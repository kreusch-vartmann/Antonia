<script lang="ts">
	import { enhance } from '$app/forms';
	import SettingsEditor from '#lib/components/SettingsEditor.svelte';
	import ModePicker from '#lib/components/ModePicker.svelte';
	import ScenarioPicker from '#lib/components/ScenarioPicker.svelte';
	import ScenarioIcon from '#lib/components/game/ScenarioIcon.svelte';
	import GroupPicker from '#lib/components/GroupPicker.svelte';
	import QuantityVisual from '#lib/components/visual/QuantityVisual.svelte';
	import { sectionsByClass } from '#lib/domain/groups.ts';
	import { MODE_LABEL } from '#lib/domain/modes.ts';
	import { scenarioLabel, type AssignScenario } from '#lib/domain/scenarios.ts';
	import { resolveSettings } from '#lib/domain/settings.ts';
	import { date, fullName, stars } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const setResolved = $derived(resolveSettings({}));
	let pickerKey = $state(0);
	let selectedStudents = $state<string[]>([]);
	let scenarios = $state<AssignScenario[]>(['race']);
	const sections = $derived(sectionsByClass(data.students, data.groups));
	const forAssignment = $derived(resolveSettings({ set: data.set.settings }));
	const kids = $derived(
		selectedStudents.flatMap((id) => {
			const s = data.students.find((x) => x.id === id);
			return s ? [{ id, name: fullName(s), typicalMs: data.typical[id] ?? null }] : [];
		})
	);
	const keep =
		() =>
		async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) =>
			update({ reset: false });
</script>

<svelte:head><title>{data.set.name} – Antonia</title></svelte:head>

<p><a href="/lehrkraft/sets">← Aufgabensets</a></p>
<h1>{data.set.name}</h1>

<section class="card stack">
	<h2>Set</h2>
	<form method="POST" action="?/update" use:enhance={keep} class="stack">
		<label class="field">
			<span>Name</span>
			<input name="name" required maxlength="120" value={data.set.name} />
		</label>
		<label class="field">
			<span>Beschreibung (für das Kind sichtbar)</span>
			<input name="description" maxlength="1000" value={data.set.description ?? ''} />
		</label>
		{#key data.set.updatedAt}
			<SettingsEditor
				level="set"
				layer={data.set.settings}
				inherited={setResolved.values}
				inheritedSources={setResolved.sources}
				kind={data.kind}
				title="Einstellungen für dieses Set"
			/>
		{/key}
		<label class="row">
			<input type="checkbox" name="rememberDisplay" /> Material und Farben auch für neue Sets verwenden
		</label>
		{#if form?.saved === 'set'}<p class="success" role="status">Gespeichert.</p>{/if}
		{#if form?.error}<p class="error">{form.error}</p>{/if}
		<div><button class="btn btn-primary">Speichern</button></div>
	</form>
</section>

<section class="card stack">
	<div class="spread">
		<h2>Aufgaben ({data.items.length})</h2>
		<div class="row">
			<form method="POST" action="?/shuffle" use:enhance>
				<button class="btn small" disabled={data.items.length < 2}
					>Reihenfolge per Zufall ändern</button
				>
			</form>
			<a class="btn small" href="/lehrkraft/sets/{data.set.id}/aufgabe/neu">Einzelne Aufgabe</a>
			<a class="btn btn-primary small" href="/lehrkraft/sets/{data.set.id}/aufgaben"
				>Aufgaben hinzufügen</a
			>
		</div>
	</div>
	{#if data.items.length === 0}
		<p class="muted">
			Noch keine Aufgaben. <a href="/lehrkraft/sets/{data.set.id}/aufgaben">Aufgaben hinzufügen</a>
		</p>
	{:else}
		<ol class="items">
			{#each data.items as item, i (item.itemId)}
				<li>
					<div class="spread">
						<span>
							<a href="/lehrkraft/sets/{data.set.id}/aufgabe/{item.taskId}">{item.label}</a>
							{#if item.quantity}
								<QuantityVisual n={item.quantity.n} display={item.quantity.display} size="small" />
							{:else}
								<span class="muted small">→ {item.answer}</span>
							{/if}
							{#if item.decompose}
								<span class="tag"
									>Zerlegung: {item.decompose === 'equation' ? 'neue Gleichung' : 'Kästchen'}</span
								>
							{/if}
						</span>
						<span class="row">
							<form method="POST" action="?/move" use:enhance>
								<input type="hidden" name="taskId" value={item.taskId} />
								<button
									class="btn small"
									name="dir"
									value="up"
									disabled={i === 0}
									aria-label="nach oben">↑</button
								>
								<button
									class="btn small"
									name="dir"
									value="down"
									disabled={i === data.items.length - 1}
									aria-label="nach unten">↓</button
								>
							</form>
							<form method="POST" action="?/remove" use:enhance>
								<input type="hidden" name="taskId" value={item.taskId} />
								<button class="btn small btn-danger" aria-label="aus Set entfernen">✕</button>
							</form>
						</span>
					</div>
				</li>
			{/each}
		</ol>
	{/if}
</section>

<section class="card stack" id="zuweisen">
	<h2>Zuweisungen</h2>
	{#if data.assignments.length > 0}
		<div class="table-wrap">
			<table>
				<thead
					><tr
						><th>Kind</th><th>Zeitraum</th><th>Spiel</th><th>Rennarten</th><th class="num"
							>Rennen</th
						><th>Beste</th><th></th></tr
					></thead
				>
				<tbody>
					{#each data.assignments as a (a.id)}
						<tr class:muted={a.archived}>
							<td>{fullName(a)}{a.archived ? ' (beendet)' : ''}</td>
							<td
								>{a.startsOn ? date(a.startsOn) : 'ab sofort'} – {a.endsOn
									? date(a.endsOn)
									: 'offen'}</td
							>
							<td class="game">
								<ScenarioIcon scenario={a.scenario} size={28} />
								{scenarioLabel(a.scenario)}
							</td>
							<td>{a.modes.map((m) => MODE_LABEL[m]).join(', ')}</td>
							<td class="num">{a.runs}</td>
							<td>{stars(a.bestStars)}</td>
							<td><a class="btn small" href="/lehrkraft/zuweisungen/{a.id}">Bearbeiten</a></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}

	{#if data.students.length === 0}
		<p class="muted">Lege zuerst <a href="/lehrkraft/kinder/neu">Kinder</a> an.</p>
	{:else}
		<form
			method="POST"
			action="?/assign"
			use:enhance={() =>
				async ({ result, update }) => {
					await update();
					pickerKey++;
					if (result.type === 'success') selectedStudents = [];
				}}
			class="stack"
		>
			<h3>Neu zuweisen</h3>
			<GroupPicker groups={data.groups} bind:selected={selectedStudents} />
			{#each sections as sec (sec.key)}
				<div class="class-block">
					{#if sec.name}<strong class="class-title">{sec.name}</strong>{/if}
					<div class="row">
						{#each sec.students as s (s.id)}
							<label class="row"
								><input
									type="checkbox"
									name="studentId"
									value={s.id}
									bind:group={selectedStudents}
								/>
								{fullName(s)}</label
							>
						{/each}
					</div>
				</div>
			{/each}
			<div class="grid-2">
				<label class="field"><span>Ab (optional)</span><input type="date" name="startsOn" /></label>
				<label class="field"><span>Bis (optional)</span><input type="date" name="endsOn" /></label>
			</div>
			<ScenarioPicker bind:selected={scenarios} />
			{#key pickerKey}
				<ModePicker
					taskCount={data.items.length}
					inputCount={data.inputCount}
					rounds={forAssignment.values.rounds}
					{kids}
					{scenarios}
				/>
			{/key}
			<SettingsEditor
				level="assignment"
				layer={{}}
				inherited={forAssignment.values}
				inheritedSources={forAssignment.sources}
				exclude={['targetTime']}
				title="Weitere Optionen für diese Zuweisung"
			/>
			{#if form?.saved === 'assign'}<p class="success" role="status">Zugewiesen.</p>{/if}
			<div>
				<button class="btn btn-primary" disabled={data.items.length === 0 || scenarios.length === 0}
					>Zuweisen</button
				>
			</div>
		</form>
	{/if}
</section>

<style>
	.class-block {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	section {
		margin-top: var(--space-6);
	}
	.items {
		padding-left: var(--space-6);
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.items li {
		border-bottom: 1px solid var(--color-border);
		padding-bottom: var(--space-2);
	}
	.items form {
		display: inline-flex;
		gap: var(--space-1);
	}
</style>
