import { describe, expect, it } from 'vitest';
import {
	SCENARIOS,
	awardFor,
	cleanScenarios,
	gameOf,
	modesFor,
	parseGameScenario,
	scenarioLabel,
	scenarioOrder
} from './scenarios';
import { RUN_MODES, TROPHY_LABEL, trophyFor } from './modes';

describe('scenarios', () => {
	it('the race keeps its prizes and texts', () => {
		for (const m of RUN_MODES) expect(awardFor('race', m)).toBe(trophyFor(m));
		expect(SCENARIOS.race.texts.hint).toBe('Boxenstopp! Hier ist ein Tipp.');
		expect(SCENARIOS.race.texts.awardLabel('silver')).toBe(TROPHY_LABEL.silver);
		expect(SCENARIOS.race.texts.won('bronze')).toBe('Du hast einen bronzenen Pokal gewonnen!');
	});

	it('rocket: a photo for every mode, the best time gets the blue frame', () => {
		expect(awardFor('rocket', 'time')).toBe('gold');
		expect(awardFor('rocket', 'record')).toBe('record');
		expect(SCENARIOS.rocket.texts.awardLabel('gold')).toBe('Foto mit goldenem Rahmen');
	});

	it('labyrinth: only "Normal" and "Fehlerfrei"', () => {
		expect(modesFor('maze', RUN_MODES)).toEqual(['normal', 'flawless']);
		expect(modesFor('maze', ['time', 'record'])).toEqual([]);
		expect(modesFor('rocket', ['time', 'normal'])).toEqual(['normal', 'time']);
		expect(SCENARIOS.maze.texts.awardLabel('silver')).toBe('Urkunde mit silbernem Siegel');
	});

	it('parsing and order', () => {
		expect(cleanScenarios(['maze', 'x', 'choice', 'race'])).toEqual(['race', 'maze', 'choice']);
		expect(parseGameScenario('rocket')).toBe('rocket');
		expect(parseGameScenario('choice')).toBeNull();
		expect(gameOf(undefined)).toBe('race');
		expect(scenarioLabel('choice')).toBe('Kind wählt das Spiel');
		expect(scenarioOrder(['maze', 'race', 'x'])).toEqual(['race', 'maze', 'x']);
	});
});
