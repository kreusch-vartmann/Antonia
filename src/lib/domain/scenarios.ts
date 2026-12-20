/**
 * Game scenarios. A set is practised in one of these games; the run engine is the same for all
 * of them, a game only shows the progress differently and has its own texts and prizes.
 */
import {
	CLOCK_OPPONENT,
	FAILED_TEXT,
	MODE_HELP,
	RUN_MODES,
	TIME_LOST_TEXT,
	TROPHY_WON,
	type RunMode,
	type TrophyKind
} from './modes';

export const GAME_SCENARIOS = ['race', 'rocket', 'maze'] as const;
export type GameScenario = (typeof GAME_SCENARIOS)[number];

/** What a teacher can assign: one game, or the child chooses the game itself. */
export const ASSIGN_SCENARIOS = [...GAME_SCENARIOS, 'choice'] as const;
export type AssignScenario = (typeof ASSIGN_SCENARIOS)[number];

/** Prize of a finished run: bronze, silver, gold, or the stopwatch ("Bestzeit jagen"). */
export type AwardKind = TrophyKind | 'record';

/** Extra data of a prize: the alien on a photo, or the labyrinth on a certificate. */
export interface AwardMeta {
	species?: string;
	pose?: string;
	isNew?: boolean;
	seed?: number;
	world?: number;
	n?: number;
	choices?: (0 | 1)[];
}

export interface ScenarioTexts {
	/** Help per mode on the child's card. */
	modeHelp: Record<RunMode, string>;
	/** Boxenstopp text after a mistake when a hint is shown. */
	hint: string;
	failedTitle: string;
	failedText: string;
	/** Name of the opponent in "Gegen die Zeit" (null: the mode does not exist). */
	opponent: string | null;
	/** Start screen of "Gegen die Zeit", e.g. "Der Zeitmonstertruck fährt in 1:30 ins Ziel." */
	timeStart: (clock: string) => string;
	timeLost: string;
	/** "Gegen die Zeit" while running: the child is ahead / the opponent is ahead. */
	leadMe: string;
	leadOpponent: string;
	/** In the "Möchtest du aufhören?" dialog in "Gegen die Zeit". */
	opponentGoesOn: string;
	goOn: string;
	again: string;
	finished: string;
	/** "Bestzeit jagen" is locked until a flawless run. */
	recordLocked: string;
	/** "Du hast … gewonnen!" / "Du bekommst …". */
	won: (kind: AwardKind) => string;
	/** Name of a prize, e.g. "Bronzener Pokal". */
	awardLabel: (kind: AwardKind) => string;
}

export interface ScenarioDef {
	id: GameScenario;
	/** Heading, e.g. on the display case. */
	label: string;
	/** For the teacher when assigning. */
	description: string;
	modes: readonly RunMode[];
	/** Prize per mode (missing: no prize). */
	awards: Partial<Record<RunMode, AwardKind>>;
	texts: ScenarioTexts;
}

const ADJ: Record<AwardKind, string> = {
	bronze: 'bronzen',
	silver: 'silbern',
	gold: 'golden',
	record: 'blau'
};

export const SCENARIOS: Record<GameScenario, ScenarioDef> = {
	race: {
		id: 'race',
		label: 'Autorennen',
		description: 'Jede gelöste Aufgabe bringt das Auto ein Stück weiter bis ins Ziel.',
		modes: RUN_MODES,
		awards: { normal: 'bronze', flawless: 'silver', time: 'gold' },
		texts: {
			modeHelp: MODE_HELP,
			hint: 'Boxenstopp! Hier ist ein Tipp.',
			failedTitle: 'Motorschaden!',
			failedText: FAILED_TEXT,
			opponent: CLOCK_OPPONENT,
			timeStart: (c) => `Der ${CLOCK_OPPONENT} fährt in ${c} ins Ziel.`,
			timeLost: TIME_LOST_TEXT,
			leadMe: 'Du liegst vorn!',
			leadOpponent: `Der ${CLOCK_OPPONENT} liegt vorn – gib Gas!`,
			opponentGoesOn: `Der ${CLOCK_OPPONENT} fährt weiter.`,
			goOn: 'Weiterfahren',
			again: 'Nochmal fahren',
			finished: 'Geschafft! Du bist im Ziel.',
			recordLocked: 'Fahre zuerst einmal „Fehlerfrei“, dann kannst du deine Bestzeit jagen.',
			won: (k) => (k === 'record' ? '' : `Du hast einen ${TROPHY_WON[k]} gewonnen!`),
			awardLabel: (k) => (k === 'record' ? 'Bestzeit' : `${capital(ADJ[k])}er Pokal`)
		}
	},
	rocket: {
		id: 'rocket',
		label: 'Raketenstart',
		description:
			'Jede gelöste Aufgabe tankt die Rakete auf. Ist sie voll, startet sie und das Kind fotografiert Außerirdische.',
		modes: RUN_MODES,
		awards: { normal: 'bronze', flawless: 'silver', time: 'gold', record: 'record' },
		texts: {
			modeHelp: {
				normal: 'Tanke die Rakete voll. Fehler sind erlaubt.',
				flawless: 'Tanke ohne einen Fehler. Sonst gibt es ein Leck in der Leitung.',
				record: 'Tanke fehlerfrei und sei schneller als deine Bestzeit.',
				time: 'Starte, bevor die Regenwolke da ist. Fehler sind erlaubt.'
			},
			hint: 'Tankpause! Hier ist ein Tipp.',
			failedTitle: 'Leck in der Leitung!',
			failedText: 'Der Treibstoff ist ausgelaufen. Beim nächsten Versuch klappt es bestimmt!',
			opponent: 'Regenwolke',
			timeStart: (c) => `Die Regenwolke ist in ${c} da.`,
			timeLost:
				'Die Regenwolke war schneller, die Rakete durfte nicht starten. Aber es klappt bestimmt bald, wenn Du weiter fleißig übst.',
			leadMe: 'Die Wolke ist noch weit weg!',
			leadOpponent: 'Die Wolke kommt näher – weiter tanken!',
			opponentGoesOn: 'Die Regenwolke kommt weiter näher.',
			goOn: 'Weiter tanken',
			again: 'Nochmal starten',
			finished: 'Geschafft! Die Rakete ist gestartet.',
			recordLocked: 'Starte zuerst einmal „Fehlerfrei“, dann kannst du deine Bestzeit jagen.',
			won: (k) => `Du bekommst ein Foto mit ${ADJ[k]}em Rahmen!`,
			awardLabel: (k) => `Foto mit ${ADJ[k]}em Rahmen`
		}
	},
	maze: {
		id: 'maze',
		label: 'Labyrinth',
		description:
			'Ein Avatar läuft durch ein Labyrinth. Jedes Hindernis ist eine Aufgabe. Das Kind wählt an Abzweigungen den Weg.',
		modes: ['normal', 'flawless'],
		awards: { normal: 'bronze', flawless: 'silver' },
		texts: {
			modeHelp: {
				normal: 'Finde den Ausgang. Fehler sind erlaubt.',
				flawless: 'Finde den Ausgang ohne einen Fehler. Sonst versperrt eine Mauer den Weg.',
				record: '',
				time: ''
			},
			hint: 'Kurze Pause! Hier ist ein Tipp.',
			failedTitle: 'Der Weg ist versperrt!',
			failedText: 'Eine Mauer steht im Weg. Beim nächsten Versuch klappt es bestimmt!',
			opponent: null,
			timeStart: () => '',
			timeLost: '',
			leadMe: '',
			leadOpponent: '',
			opponentGoesOn: '',
			goOn: 'Weiterlaufen',
			again: 'Nochmal laufen',
			finished: 'Geschafft! Du hast den Ausgang gefunden.',
			recordLocked: '',
			won: (k) => `Du bekommst eine Urkunde mit ${ADJ[k]}em Siegel!`,
			awardLabel: (k) => `Urkunde mit ${ADJ[k]}em Siegel`
		}
	}
};

function capital(s: string) {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

export function isGameScenario(value: unknown): value is GameScenario {
	return GAME_SCENARIOS.includes(value as GameScenario);
}

export function parseGameScenario(value: unknown): GameScenario | null {
	return isGameScenario(value) ? value : null;
}

/** Assignable scenarios in canonical order; unknown values are dropped. */
export function cleanScenarios(values: unknown[]): AssignScenario[] {
	return ASSIGN_SCENARIOS.filter((s) => values.includes(s));
}

/** Old rows or unknown values count as race. */
export function gameOf(value: unknown): GameScenario {
	return isGameScenario(value) ? value : 'race';
}

/** Modes of a game that the teacher allowed (canonical order). */
export function modesFor(scenario: GameScenario, allowed: readonly RunMode[]): RunMode[] {
	return SCENARIOS[scenario].modes.filter((m) => allowed.includes(m));
}

export function awardFor(scenario: GameScenario, mode: RunMode): AwardKind | null {
	return SCENARIOS[scenario].awards[mode] ?? null;
}

export function scenarioLabel(id: string): string {
	if (id === 'choice') return 'Kind wählt das Spiel';
	return isGameScenario(id) ? SCENARIOS[id].label : 'Weitere Spiele';
}

/** Known scenarios in their order, then unknown ones as they appear. */
export function scenarioOrder(ids: string[]): string[] {
	const known: string[] = GAME_SCENARIOS.filter((id) => ids.includes(id));
	return [...known, ...[...new Set(ids)].filter((id) => !known.includes(id))];
}
