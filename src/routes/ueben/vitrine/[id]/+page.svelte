<script lang="ts">
	import HintVisual from '#lib/components/race/HintVisual.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import AlienPhoto from '#lib/components/rocket/AlienPhoto.svelte';
	import MazeCertificate from '#lib/components/maze/MazeCertificate.svelte';
	import AwardBadge from '#lib/components/game/AwardBadge.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import { speak, speechBroken } from '#lib/client/speech.ts';
	import { TROPHY_LABEL, clock, type TrophyKind } from '#lib/domain/modes.ts';
	import { gameOf, SCENARIOS, type AwardKind } from '#lib/domain/scenarios.ts';
	import { dateTime, mistakes } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(data.trophy);
	const kind = $derived<AwardKind>(t.kind as AwardKind);
	const isRecord = $derived(kind === 'record');
	const isTrophy = $derived(kind === 'bronze' || kind === 'silver' || kind === 'gold');
	const label = $derived(
		isRecord
			? 'Bestzeit'
			: isTrophy
				? TROPHY_LABEL[kind as TrophyKind]
				: SCENARIOS[gameOf(t.scenario)].texts.awardLabel(kind)
	);
</script>

<svelte:head><title>{label} – Antonia</title></svelte:head>

<main class="detail">
	<p class="row">
		<IconButton icon="trophy" label="Zur Vitrine" href="/ueben/vitrine" />
		<IconButton icon="home" label="Zur Übersicht" href="/ueben" />
	</p>

	<header class="head">
		<div class="cup" class:wide={t.scenario !== 'race'}>
			{#if t.scenario === 'rocket' && t.meta.species}
				<AlienPhoto species={t.meta.species} pose={t.meta.pose ?? 'wave'} kind={t.kind} label />
			{:else if t.scenario === 'maze' && t.meta.seed !== undefined}
				<MazeCertificate
					seed={t.meta.seed}
					world={t.meta.world ?? 0}
					n={t.meta.n ?? 1}
					choices={t.meta.choices ?? []}
					kind={t.kind}
					label
				/>
			{:else}
				<AwardBadge scenario={gameOf(t.scenario)} kind={t.kind} label />
			{/if}
		</div>
		<div>
			<h1>{t.setName}</h1>
			{#if t.scenario === 'rocket' && t.meta.species}
				<p><a href="/ueben/vitrine/alien/{t.meta.species}">Alle Fotos dieser Art</a></p>
			{/if}
			<p>{label} · erworben am {dateTime(t.earnedAt)} Uhr</p>
			<p>
				<strong>{mistakes(t.mistakes)}</strong>
				{#if t.mode === 'time' && t.durationMs !== null}
					· Zeit: <strong>{clock(t.durationMs)}</strong>
					{#if t.targetMs !== null}(Ziel: {clock(t.targetMs)}){/if}
				{/if}
			</p>
		</div>
	</header>

	{#if data.tasks.length === 0}
		<p class="empty">Die Einzelheiten zu dieser Übung sind nicht mehr gespeichert.</p>
	{:else}
		<h2>Deine Aufgaben</h2>
		<ol class="tasks">
			{#each data.tasks as task, i (i)}
				<li class="task" class:wrong={task.wrong.length > 0}>
					{#if task.question}<p class="question">{task.question}</p>{/if}
					<p class="line">
						<span class="mark" aria-hidden="true">{task.wrong.length === 0 ? '✓' : '!'}</span>
						<span class="expr">{task.text}</span>
						<span class="visually-hidden">
							{task.wrong.length === 0 ? 'gleich richtig' : 'mit Fehlern'}
						</span>
					</p>
					{#if task.wrong.length > 0}
						<p class="given">
							Deine falschen Antworten: <strong>{task.wrong.join(', ')}</strong>
						</p>
						{#if task.hint}
							<div class="hint">
								{#if task.hint.text}
									<p><strong>Tipp:</strong> {task.hint.text}</p>
								{/if}
								{#if task.hint.visual}
									<HintVisual visual={task.hint.visual} display={data.display} />
								{/if}
								{#if task.hint.text}
									<button
										class="btn small"
										disabled={$speechBroken}
										onclick={() => speak(task.hint?.text ?? '')}
										><Icon name="speaker" /> Tipp vorlesen</button
									>
								{/if}
							</div>
						{/if}
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
</main>

<style>
	.detail {
		max-width: 50rem;
		margin: 0 auto;
		padding: var(--space-4);
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-6);
		background: #fff;
		border-radius: 1.2rem;
		padding: var(--space-4) var(--space-6);
	}
	.head h1,
	.head p {
		margin: 0 0 var(--space-1);
	}
	.cup {
		width: 6rem;
		flex: none;
	}
	.cup.wide {
		width: 14rem;
	}
	.empty {
		margin-top: var(--space-6);
		font-size: 1.2em;
	}
	.tasks {
		list-style: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.task {
		background: #fff;
		border: 3px solid #d9e4d2;
		border-radius: 1rem;
		padding: var(--space-3) var(--space-4);
	}
	.task.wrong {
		border-color: #e0b84c;
	}
	.question,
	.given {
		margin: 0 0 var(--space-1);
	}
	.line {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		margin: 0;
		font-size: 1.5em;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.mark {
		width: 1.6em;
		height: 1.6em;
		border-radius: 50%;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: #e5f4ea;
		color: #1d6b3d;
		font-size: 0.8em;
	}
	.wrong .mark {
		background: #fff3d6;
		color: #7a4d00;
	}
	.hint {
		background: #fff8e6;
		border: 2px dashed #e0b84c;
		border-radius: var(--radius);
		padding: var(--space-2) var(--space-3);
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		align-items: center;
	}
	.hint p {
		margin: 0;
	}
</style>
