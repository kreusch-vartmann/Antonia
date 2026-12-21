<script lang="ts">
	import RaceCar from '#lib/components/race/RaceCar.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import AwardBadge from '#lib/components/game/AwardBadge.svelte';
	import ScenarioIcon from '#lib/components/game/ScenarioIcon.svelte';
	import { MODE_LABEL, clock, clockPrecise } from '#lib/domain/modes.ts';
	import { SCENARIOS, awardFor, type GameScenario } from '#lib/domain/scenarios.ts';
	import { date, truncate } from '#lib/format.ts';
	import type { RaceGroup } from '#lib/server/services/sets.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// only one card is open at a time; a single card starts open
	let chosen = $state<string | null | undefined>(undefined);
	const open = $derived(
		chosen !== undefined ? chosen : data.races.length === 1 ? data.races[0].key : null
	);
	const toggle = (key: string) => (chosen = open === key ? null : key);
	/** Card "Kind wählt das Spiel": the game the child looks at. */
	let picked = $state<Record<string, GameScenario>>({});
	const gameOfCard = (r: RaceGroup) => picked[r.key] ?? r.games[0]?.scenario ?? 'race';
	const variantsOf = (r: RaceGroup) =>
		r.scenario === 'choice'
			? (r.games.find((g) => g.scenario === gameOfCard(r))?.variants ?? [])
			: r.variants;
</script>

<svelte:head><title>Üben – Antonia</title></svelte:head>

<main class="home">
	<header class="spread">
		<div class="hello">
			<RaceCar model={data.me.car.model} color={data.me.car.color} size={90} label="Dein Auto" />
			<h1>Hallo {data.me.displayName}!</h1>
		</div>
		<div class="row">
			<IconButton icon="trophy" label="Vitrine" href="/ueben/vitrine" />
			<IconButton icon="car" label="Garage" href="/ueben/garage" />
			<form method="POST" action="/logout">
				<IconButton icon="logout" label="Abmelden" type="submit" />
			</form>
		</div>
	</header>

	{#if data.races.length === 0}
		<p class="empty">
			Gerade gibt es keine Aufgaben für dich. Frag deine Lehrerin oder deinen Lehrer.
		</p>
	{:else}
		<h2>Deine Übungen</h2>
		<ul class="cards">
			{#each data.races as r (r.key)}
				{@const isOpen = open === r.key}
				<li class="race-card" class:open={isOpen}>
					<button
						type="button"
						class="race-head"
						aria-expanded={isOpen}
						aria-controls="modes-{r.key}"
						onclick={() => toggle(r.key)}
					>
						<span class="arrow" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
						<span class="sc"><ScenarioIcon scenario={r.scenario} size={44} label /></span>
						<span class="head-text">
							<span class="title">{r.setName}</span>
							{#if r.description}
								<span class="desc">{isOpen ? r.description : truncate(r.description, 80)}</span>
							{/if}
							<span class="meta">
								{r.items} Aufgaben
								{#if r.endsOn}· bis {date(r.endsOn)}{/if}
							</span>
						</span>
						{#if !isOpen && r.scenario !== 'choice'}
							<span class="cups">
								{#each r.variants as v (v.assignmentId + v.mode)}
									{@const won = v.mode === 'record' ? !!v.best : v.stars > 0}
									<span
										class="mini"
										class:won
										role="img"
										aria-label="{MODE_LABEL[v.mode]}: {won ? 'geschafft' : 'noch offen'}"
									>
										<AwardBadge
											scenario={v.scenario}
											kind={awardFor(v.scenario, v.mode)}
											size={30}
										/>
									</span>
								{/each}
							</span>
						{/if}
					</button>
					<div class="modes" id="modes-{r.key}" hidden={!isOpen}>
						{#if r.scenario === 'choice'}
							<div class="games" role="group" aria-label="Spiel auswählen">
								{#each r.games as g (g.scenario)}
									<button
										type="button"
										class="game-btn"
										aria-pressed={gameOfCard(r) === g.scenario}
										onclick={() => (picked[r.key] = g.scenario)}
									>
										<ScenarioIcon scenario={g.scenario} size={36} />
										{SCENARIOS[g.scenario].label}
									</button>
								{/each}
							</div>
						{/if}
						{#each variantsOf(r) as v (v.assignmentId + v.mode)}
							{@const label = `${MODE_LABEL[v.mode]}${v.mode === 'time' ? ` · ${clock(v.targetTime * 1000)}` : ''}`}
							{@const kind = awardFor(v.scenario, v.mode)}
							{#if v.mode === 'record' && !v.best}
								<div class="mode record locked">
									<span class="cup"><AwardBadge scenario={v.scenario} {kind} size={34} /></span>
									<span class="mode-text">
										<strong>{label}</strong>
										<small>{SCENARIOS[v.scenario].texts.recordLocked}</small>
									</span>
								</div>
							{:else}
								<a
									class="mode {kind ?? 'record'}"
									data-sveltekit-preload-data="off"
									href="/ueben/spiel/{v.assignmentId}?mode={v.mode}&spiel={v.scenario}"
									aria-label={v.mode === 'record' && v.best
										? `${r.setName} – ${label}, Bestzeit ${clockPrecise(v.best.durationMs)} vom ${date(v.best.at)}`
										: `${r.setName} – ${label}, ${v.stars} Sterne`}
								>
									<span class="cup"><AwardBadge scenario={v.scenario} {kind} size={34} /></span>
									<span class="mode-text">
										<strong>{label}</strong>
										<small>
											{SCENARIOS[v.scenario].texts.modeHelp[v.mode]}
											{#if v.endsOn}· bis {date(v.endsOn)}{/if}
										</small>
									</span>
									{#if v.mode === 'record' && v.best}
										<span class="best">
											<small>Bestzeit</small>
											<strong>{clockPrecise(v.best.durationMs)}</strong>
											<small>{date(v.best.at)}</small>
										</span>
									{:else}
										<span class="stars" aria-hidden="true">
											{#each [1, 2, 3] as n (n)}<span class:on={n <= v.stars}>★</span>{/each}
										</span>
									{/if}
								</a>
							{/if}
						{/each}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</main>

<style>
	.home {
		max-width: 60rem;
		margin: 0 auto;
		padding: var(--space-4);
	}
	.hello {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	h1 {
		margin: 0;
	}
	.empty {
		font-size: 1.3em;
		margin-top: var(--space-8);
		text-align: center;
	}
	.cards {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
		gap: var(--space-4);
	}
	.race-card {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		padding: var(--space-4) var(--space-6);
		background: #fff;
		border-radius: 1.2rem;
		border: 3px solid #d9e4d2;
		color: var(--color-text);
	}
	.race-card.open {
		grid-column: 1 / -1;
	}
	.race-head {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		width: 100%;
		min-height: 3.75rem;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: inherit;
		text-align: left;
		cursor: pointer;
	}
	.race-head:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 4px;
		border-radius: 0.6rem;
	}
	.arrow {
		flex: none;
		font-size: 1.6rem;
		width: 1.5rem;
		text-align: center;
	}
	.head-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.cups {
		flex: none;
		display: flex;
		gap: var(--space-1);
		align-items: center;
	}
	.mini {
		display: inline-flex;
		opacity: 0.35;
		filter: grayscale(1);
		color: #5b8fd9;
	}
	.mini.won {
		opacity: 1;
		filter: none;
	}
	.modes[hidden] {
		display: none;
	}
	.modes {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin-top: auto;
	}
	.mode {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-2) var(--space-3);
		border: 3px solid var(--color-border);
		border-radius: 1rem;
		text-decoration: none;
		color: var(--color-text);
		min-height: 3.75rem;
	}
	.mode.bronze {
		border-color: #c27c43;
	}
	.mode.silver {
		border-color: #9aa4af;
	}
	.mode.gold {
		border-color: #e8b218;
	}
	.mode.record {
		border-color: #5b8fd9;
	}
	.mode.locked {
		background: #f1f2f4;
		cursor: not-allowed;
		border-style: dashed;
		border-color: #9aa1a8;
	}
	.mode.locked .cup {
		opacity: 0.5;
		filter: grayscale(1);
	}
	.mode.locked .mode-text small {
		color: #4b5058;
	}
	.best {
		flex: none;
		margin-left: auto;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
	}
	.best strong {
		font-size: 1.4rem;
	}
	.best small {
		color: var(--color-muted);
		font-size: 0.8em;
	}
	.mode:hover:not(.locked),
	.mode:focus-visible:not(.locked) {
		background: #f4f8ff;
		border-color: var(--color-primary);
	}
	.cup {
		flex: none;
		width: 2.2rem;
		display: flex;
		justify-content: center;
	}
	.mode.record .cup {
		color: #5b8fd9;
	}
	.mode-text {
		display: flex;
		flex-direction: column;
	}
	.mode-text small {
		color: var(--color-muted);
		font-size: 0.8em;
	}
	.title {
		font-size: 1.4em;
		font-weight: 800;
	}
	.desc,
	.meta {
		color: var(--color-muted);
	}
	.stars {
		flex: none;
		margin-left: auto;
		font-size: 1.4rem;
		white-space: nowrap;
		color: #d8d8d8;
	}
	.stars .on {
		color: #f2b705;
	}
	.sc {
		flex: none;
		display: flex;
	}
	.games {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-bottom: var(--space-2);
	}
	.game-btn {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 3.75rem;
		padding: var(--space-2) var(--space-3);
		border: 3px solid var(--color-border);
		border-radius: 1rem;
		background: #fff;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.game-btn[aria-pressed='true'] {
		border-color: var(--color-primary);
		background: #f4f8ff;
	}
</style>
