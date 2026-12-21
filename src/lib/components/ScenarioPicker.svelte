<script lang="ts">
	import ScenarioIcon from './game/ScenarioIcon.svelte';
	import {
		ASSIGN_SCENARIOS,
		SCENARIOS,
		scenarioLabel,
		type AssignScenario
	} from '#lib/domain/scenarios.ts';

	interface Props {
		/** Checked games; bindable so that the mode picker can follow. */
		selected?: AssignScenario[];
	}

	let { selected = $bindable(['race']) }: Props = $props();

	const HELP: Record<AssignScenario, string> = {
		race: SCENARIOS.race.description,
		rocket: SCENARIOS.rocket.description,
		maze: `${SCENARIOS.maze.description} Nur „Normal“ und „Fehlerfrei“.`,
		choice: 'Das Kind sucht sich auf seiner Karte selbst aus, welches Spiel es spielt.'
	};
</script>

<fieldset class="scenarios">
	<legend>Spiel</legend>
	<p class="muted small">
		Für jedes angehakte Spiel bekommt das Kind eine eigene Karte. Bei „Kind wählt das Spiel“ gibt es
		eine Karte, auf der das Kind das Spiel aussucht.
	</p>
	{#each ASSIGN_SCENARIOS as s (s)}
		<label class="scenario">
			<input type="checkbox" name="scenario" value={s} bind:group={selected} />
			<span class="icon"><ScenarioIcon scenario={s} size={36} /></span>
			<span class="text">
				<strong>{scenarioLabel(s)}</strong>
				<small class="muted">{HELP[s]}</small>
			</span>
		</label>
	{/each}
	{#if selected.length === 0}
		<p class="warn" role="status">Bitte mindestens ein Spiel auswählen.</p>
	{/if}
</fieldset>

<style>
	.scenario {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-1) 0;
	}
	.icon {
		width: 2.6rem;
		flex: none;
		display: flex;
		justify-content: center;
	}
	.text {
		display: flex;
		flex-direction: column;
	}
	.warn {
		padding: var(--space-2) var(--space-3);
		background: #fff3d6;
		color: #7a4d00;
		border-radius: 0.5rem;
		font-weight: 600;
	}
</style>
