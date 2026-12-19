# Antonia – Arbeitsplan Lehreransicht, Zuweisungen, Zielzeit, Dienes (Rückmeldung Dez. 2026)

> **Stand: umgesetzt (Phasen 1–9).** `npm run check`, `npm test` (273 Tests) und `npm run lint`
> lokal grün; die E2E-Tests (`npm run test:e2e`) liefen in der CI (lokal kein PostgreSQL/Redis
> verfügbar).

Dieser Plan ist so geschrieben, dass er **Schritt für Schritt von oben nach unten** abgearbeitet
werden kann. Jeder Schritt nennt Dateien, genaue Änderungen, Tests und ein Abnahmekriterium.
Wenn etwas im Code anders aussieht als hier beschrieben, erst nachlesen und dann so anpassen, dass
das beschriebene Verhalten entsteht. Den bestehenden Code nicht „aufräumen“. Codebeispiele in
diesem Plan sind Vorlagen: Namen, Typen und Dateipfade bitte genau so übernehmen.

> **Grundregel Datenschutz:** Keine realen Personendaten, Passwörter, Secrets oder Dumps ins
> Repository. Testdaten immer erfunden (z. B. „Klasse 1z“, „Testkind“).

---

## 0. Arbeitsweise (gilt für jede Phase)

1. Node liegt nicht im Standard-PATH. In jeder Shell zuerst:
   `export PATH=$HOME/.local/bin:$PATH`
2. Nach **jedem** nummerierten Schritt: `npm run check` (0 Fehler), `npm test` (grün),
   `npm run lint` (bei Formatfehlern `npm run format`).
3. Nach jeder **Phase** ein Commit mit englischer Nachricht (Vorschläge am Ende).
4. **Eine** Schemaänderung (Phase 3): neue Spalte `run.excluded_from_timing`. Die Migration wird
   mit `npm run db:generate` erzeugt, nicht von Hand geschrieben.
5. Stil: Svelte 5 Runes, Tabs, deutsche UI-Texte, englische Code-Kommentare (sparsam), reine
   Logik in `src/lib/domain` mit Unit-Tests daneben (`*.test.ts`), Datenbankzugriffe in
   `src/lib/server/services`, Servertests in `tests/unit/services.test.ts` (PGlite).
6. Bestehende Muster übernehmen: Formulare mit `use:enhance`, Fehler über `guarded()` /
   `ValidationError`, Zugriffsschutz über `requireTeacher(event)` und `canSeeStudent(teacherId)`.
7. E2E-Tests (`npm run test:e2e`) am Ende von Phase 4 und Phase 9.

---

## 1. Inhalt der Rückmeldung und Entscheidungen

| Nr. | Wunsch                                                                                            | Entscheidung                                                                                                                                                                                                                                                            | Phase   |
| --- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| W1  | „Übersicht“ und „Auswertung“ fast gleich → nur „Auswertung“                                       | Seite `/lehrkraft` (Übersicht) entfällt und leitet auf `/lehrkraft/auswertung` um. Der Kasten „Erste Schritte“ zieht in die Auswertung. Navigation: **Auswertung, Zuweisungen, Kinder, Aufgabensets, (Verwaltung), Konto**.                                             | 4       |
| W2  | Auswertung nach denselben Gruppen wie „Kinder“                                                    | Gleiche Darstellung wie `kinder/+page.svelte`: Abschnitte je Klasse (`sectionsByClass`), Filter „Anzeigen“ für Untergruppen.                                                                                                                                            | 4       |
| W3  | Zeitraum wählbar (7 Tage, 14 Tage, frei, „bis heute“), bleibt gespeichert, gilt auch im Lernstand | **Eine** Einstellung je Lehrkraft in `teacher.preferences.evaluationPeriod` (geräteübergreifend). Gilt für Übersicht **und** Lernstand; eine Änderung auf einer der beiden Seiten ändert beide. Standard: letzte 14 Tage. „Letzte 7 Tage“ = heute und die 6 Tage davor. | 2, 4, 5 |
| W4  | Lernstand: „Rennen“ ganz oben, nur letzte 7 Tage, Rest aufklappbar                                | „Letzte 7 Tage“ zählt vom **Ende des gewählten Zeitraums** (Bis-Datum bzw. heute) zurück. Knopf „Ältere Rennen anzeigen (n)“.                                                                                                                                           | 5       |
| W5  | Median pro mit Haken bestätigter Eingabe statt pro Aufgabe                                        | Jedes richtige `answer_event` (`kind = 'answer'`, `correct`, `ms` vorhanden) ist eine Eingabe; bei Zerlegungsaufgaben also jeder Schritt einzeln. Gilt für die Kennzahl **und** die Spalte „Nach Aufgabenart“.                                                          | 3, 5    |
| W6  | Seite „Zuweisungen“ nach Gruppen/Kindern, aufklappbar, neueste oben                               | Neue Seite `/lehrkraft/zuweisungen`. **Gruppenzuweisungen werden abgeleitet** (keine Schemaänderung): Eine Gruppe zeigt alle Sets, die mindestens einem Mitglied zugewiesen sind; bei anderen Mitgliedern steht „nicht zugewiesen“.                                     | 6       |
| W7  | Zellen: Anzahl Bearbeitungen + beste Sterne, „—“ wenn nie gefahren; Klick → Detailansicht(en)     | Gezählt werden alle nicht laufenden Rennen (auch abgebrochen / Motorschaden), unabhängig vom „Spielstand zurücksetzen“. Neue Seite zeigt alle Durchgänge untereinander, neuester oben.                                                                                  | 6       |
| W8  | Zielzeit-Vorschlag = typische Zeit pro Eingabe × Eingaben × 1,1                                   | Eingaben = Summe der Schritte aller Aufgaben × Durchgänge. Aufrunden auf ganze Sekunden, mind. 10 s. Ohne Messwerte bleibt der alte Vorschlag (ca. 12 s pro Aufgabe). Ab 2 Kindern Auswahl „für jedes Kind einzeln“ (Standard) / „für alle gleich (Durchschnitt)“.      | 7       |
| W9  | Gewertete Rennen; Rennen manuell aus der Wertung nehmen; 12 Monate                                | Zählen: `finished`, `timeUp`, `failed` **nur bei Rennart `flawless`**. Nicht: abgebrochen, laufend, ausgeschlossen. Ausschluss wirkt **nur auf Zeiten** (nicht auf „sofort richtig“ usw.). Zeitraum für den Vorschlag: 12 Monate (Konstante).                           | 3, 5    |
| W10 | Schnellzuweisung mehrerer Sets von „Aufgabensets“ aus                                             | Häkchen je Set + Knopf „Sets zuweisen (n)“ → neue Seite `/lehrkraft/sets/zuweisen`: Kinder/Gruppen wählen, Zielzeit „einzeln“ oder „Durchschnitt“. Alle Rennarten, kein Zeitraum, Set-Standards, Zielzeit-Vorschlag.                                                    | 8       |
| W11 | Kind: Einerwürfel unter den Zehnerstangen direkt nebeneinander                                    | Abstand zwischen den Würfeln 0 (die Würfel stehen dann genau unter den Feldern der Stange). Die Fünferlücke im Blitzblick (`groupFive`) bleibt.                                                                                                                         | 1       |

---

## Phase 1 – Einerwürfel ohne Abstand (W11)

**Datei:** `src/lib/components/visual/DienesVisual.svelte`

1. `const cubeGap = 4;` → `const cubeGap = 0;`
2. Sonst nichts ändern. `cubeX`, `cubesW` und die Durchstreichlinien rechnen bereits mit
   `cubeGap`; `fiveGap` (nur bei `groupFive`, Blitzblick) bleibt.

**Abnahme:** Im Tipp-Bild „42“ (Dienes) liegen die 2 Würfel lückenlos nebeneinander, linksbündig
unter der Stange, jeder Würfel genau unter einem Feld der Stange (wie im Bild der Rückmeldung).
Durchgestrichene Würfel bei Minus sind weiterhin korrekt durchgestrichen.

**Commit:** `Dienes material: single cubes without gaps, aligned under the rods`

---

## Phase 2 – Reine Logik: Zeitraum und Zeitwertung

### 2.1 Neue Datei `src/lib/domain/period.ts`

```ts
/** Evaluation period of the teacher (overview and report of a child). */
export type PeriodChoice =
	| { kind: 'last7' }
	| { kind: 'last14' }
	/** `to` is a date (YYYY-MM-DD) or 'today' (moves along with the current day). */
	| { kind: 'range'; from: string; to: string };

export interface ResolvedPeriod {
	from: string; // YYYY-MM-DD
	to: string; // YYYY-MM-DD
}

export const DEFAULT_PERIOD: PeriodChoice = { kind: 'last14' };

const dateRe = /^\d{4}-\d{2}-\d{2}$/;

export function isDay(s: unknown): s is string {
	return typeof s === 'string' && dateRe.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
}

/** Adds n days to a day (YYYY-MM-DD), n may be negative. */
export function addDays(day: string, n: number): string {
	const d = new Date(`${day}T12:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

export function resolvePeriod(c: PeriodChoice, today: string): ResolvedPeriod {
	if (c.kind === 'last7') return { from: addDays(today, -6), to: today };
	if (c.kind === 'last14') return { from: addDays(today, -13), to: today };
	return { from: c.from, to: c.to === 'today' ? today : c.to };
}

/** Validates stored or submitted data; null if invalid. */
export function parsePeriodChoice(v: unknown): PeriodChoice | null {
	if (!v || typeof v !== 'object') return null;
	const o = v as Record<string, unknown>;
	if (o.kind === 'last7' || o.kind === 'last14') return { kind: o.kind };
	if (o.kind !== 'range' || !isDay(o.from)) return null;
	if (o.to === 'today') return { kind: 'range', from: o.from, to: 'today' };
	if (!isDay(o.to) || o.to < o.from) return null;
	return { kind: 'range', from: o.from, to: o.to };
}

/** Form fields: kind, from, to, untilToday ("on"). */
export function periodChoiceFromForm(form: FormData): PeriodChoice | null {
	const kind = String(form.get('kind') ?? '');
	const to = form.get('untilToday') === 'on' ? 'today' : String(form.get('to') ?? '');
	return parsePeriodChoice({ kind, from: String(form.get('from') ?? ''), to });
}
```

**Tests** `src/lib/domain/period.test.ts`:

- `resolvePeriod({ kind: 'last7' }, '2026-12-19')` → `{ from: '2026-12-13', to: '2026-12-19' }`
- `last14` → `from: '2026-12-06'`
- `range` mit `to: 'today'` → `to` ist das übergebene Heute
- `addDays('2026-03-01', -1)` → `'2026-02-28'`; `addDays('2026-12-31', 1)` → `'2027-01-01'`
- `parsePeriodChoice`: gültige Fälle; `null` bei unbekanntem `kind`, kaputtem Datum,
  `to < from`, fehlendem `from`, `null`/String als Eingabe
- `periodChoiceFromForm` mit `untilToday=on` ignoriert `to`

### 2.2 Neue Datei `src/lib/domain/timing.ts`

```ts
import type { RunMode } from './modes';
import type { TaskContent } from './formats/types';
import { formatOf } from './formats/index';

/** Months of data used for the typical time per input (target time suggestion). */
export const TYPICAL_TIME_MONTHS = 12;
/** Buffer on top of the typical time for the race against the clock. */
export const TARGET_BUFFER = 1.1;

/**
 * Whether the times of a run count for the typical time per input: finished runs and runs
 * that ran out of time; an engine failure only in "Fehlerfrei"; never excluded or aborted runs.
 */
export function countsForTiming(status: string, mode: RunMode, excluded: boolean): boolean {
	if (excluded) return false;
	if (status === 'finished' || status === 'timeUp') return true;
	return status === 'failed' && mode === 'flawless';
}

/** Inputs confirmed with the tick in one pass (a decomposed task has several). */
export function inputCount(contents: TaskContent[]): number {
	return contents.reduce((n, c) => n + formatOf(c).steps(c), 0);
}

/** Without measured times: about 12 seconds per task, rounded to 15 s (as before). */
export function defaultTargetSeconds(tasks: number): number {
	return tasks > 0 ? Math.max(30, Math.round((tasks * 12) / 15) * 15) : 0;
}

/** Target time in seconds: typical time per input × inputs × 1.1, rounded up. */
export function suggestTargetSeconds(
	typicalMs: number | null,
	inputs: number,
	tasks: number
): number {
	if (typicalMs === null || typicalMs <= 0 || inputs <= 0) return defaultTargetSeconds(tasks);
	return Math.max(10, Math.ceil((typicalMs * inputs * TARGET_BUFFER) / 1000));
}

/** Average of the known times (null and 0 are ignored); null if none is known. */
export function averageMs(values: (number | null | undefined)[]): number | null {
	const xs = values.filter((v): v is number => typeof v === 'number' && v > 0);
	return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}
```

Hinweis: Falls `formats/index` andere Importpfade verlangt (z. B. mit `.ts`), wie in den
Nachbardateien von `src/lib/domain` importieren.

**Tests** `src/lib/domain/timing.test.ts`:

- `countsForTiming`: finished/timeUp → true; aborted/running → false; failed+flawless → true;
  failed+record → false; excluded=true → immer false
- `inputCount`: Aufgabe ohne Zerlegung = 1, mit `decompose: 'equation'` (8 + 7) = 3,
  Restdivision = 2 (Beispiel-Inhalte aus `src/lib/domain/formats/arithmetic.test.ts` übernehmen)
- `suggestTargetSeconds(2000, 10, 10)` → `22`; `(2050, 7, 7)` → `16` (15,785 aufgerundet);
  `(null, 10, 10)` → `defaultTargetSeconds(10)` = `120`; `(100, 1, 1)` → `10` (Minimum)
- `averageMs([2000, null, 4000])` → `3000`; `averageMs([null])` → `null`

**Commit (zusammen mit Phase 3):** siehe Ende.

---

## Phase 3 – Server: Zeitwertung, Median pro Eingabe, Zeitraum

### 3.1 Schema und Migration

1. `src/lib/server/db/schema.ts`, Tabelle `run`, nach `timeline` ergänzen:
   ```ts
   /** The teacher took the run out of the time evaluation (e.g. a break during the race). */
   excludedFromTiming: boolean('excluded_from_timing').notNull().default(false);
   ```
2. `npm run db:generate -- --name run_timing_exclusion` ausführen. Es entsteht
   `drizzle/0007_run_timing_exclusion.sql` mit genau
   `ALTER TABLE "run" ADD COLUMN "excluded_from_timing" boolean DEFAULT false NOT NULL;`
   sowie ein neuer Snapshot und ein Eintrag in `drizzle/meta/_journal.json`. Alles committen.
3. `npm test` – der Migrationstest (`tests/unit/migrations.test.ts`) muss grün bleiben.

### 3.2 Einstellungen der Lehrkraft

1. `src/lib/domain/preferences.ts`: Feld ergänzen
   ```ts
   /** Period of the evaluation (overview and report of a child). */
   evaluationPeriod?: PeriodChoice;
   ```
   (`import type { PeriodChoice } from './period';`)
2. `src/lib/server/services/preferences.ts`, `getPreferences`: im Rückgabeobjekt ergänzen
   `evaluationPeriod: parsePeriodChoice(p.evaluationPeriod) ?? undefined`.
   **Wichtig:** Ohne diese Zeile würde `updatePreferences` den gespeicherten Zeitraum beim
   nächsten Speichern anderer Einstellungen verlieren, weil es von `getPreferences` ausgeht.
3. Neue Datei `src/lib/server/periodAction.ts` (gemeinsame Form-Action für beide Seiten):
   ```ts
   import { fail, type RequestEvent } from '@sveltejs/kit';
   import { db, requireTeacher } from '#lib/server/auth/guard.ts';
   import { getPreferences, updatePreferences } from '#lib/server/services/preferences.ts';
   import { todayBerlin } from '#lib/server/services/sets.ts';
   import {
   	DEFAULT_PERIOD,
   	periodChoiceFromForm,
   	resolvePeriod,
   	type PeriodChoice,
   	type ResolvedPeriod
   } from '#lib/domain/period.ts';

   /** The saved period of the teacher and the dates it stands for today. */
   export async function loadPeriod(
   	teacherId: string
   ): Promise<{ choice: PeriodChoice; period: ResolvedPeriod; today: string }> {
   	const prefs = await getPreferences(db(), teacherId);
   	const choice = prefs.evaluationPeriod ?? DEFAULT_PERIOD;
   	const today = todayBerlin();
   	return { choice, period: resolvePeriod(choice, today), today };
   }

   export async function savePeriod(event: RequestEvent) {
   	const teacherId = requireTeacher(event);
   	const choice = periodChoiceFromForm(await event.request.formData());
   	if (!choice)
   		return fail(400, {
   			periodError: 'Bitte einen gültigen Zeitraum wählen (Von nicht nach Bis).'
   		});
   	await updatePreferences(db(), teacherId, { evaluationPeriod: choice });
   	return { periodSaved: true };
   }
   ```
   Falls `requireTeacher` einen anderen Event-Typ erwartet, den Typ aus `guard.ts` verwenden.

### 3.3 Auswertung (`src/lib/server/services/analytics.ts`)

1. **Ereignisse mit Rennstatus laden.** `EventRow` erweitern:
   ```ts
   type EventRow = typeof answerEvent.$inferSelect & {
   	startedAt: Date;
   	setName: string;
   	runStatus: string;
   	runMode: RunMode;
   	runExcluded: boolean;
   };
   ```
   In `eventsFor` im `select` ergänzen: `runStatus: run.status, runMode: run.mode,
runExcluded: run.excludedFromTiming` und im `map` mitgeben.
2. **Median pro Eingabe in `summarize`.**
   - Im Präsentations-Loop die Zeilen mit `correctMs` / `f.ms.push(total)` / `allMs.push(total)`
     **entfernen** (Zählung von Aufgaben, „sofort richtig“, Hilfe usw. bleibt unverändert).
   - Nach dem Präsentations-Loop einfügen:
     ```ts
     // typical time per input: every correct answer confirmed with the tick (each step)
     for (const e of events) {
     	if (e.kind !== 'answer' || !e.correct || e.ms == null) continue;
     	if (!countsForTiming(e.runStatus, e.runMode, e.runExcluded)) continue;
     	allMs.push(e.ms);
     	fam.get(e.family ?? 'sonstige')?.ms.push(e.ms);
     }
     ```
   - Ergebnisfelder `medianMs` (gesamt und je Aufgabenart) behalten ihren Namen, bedeuten jetzt
     „Median pro Eingabe“.
3. **`studentReport`**: im `select` der Rennen `excludedFromTiming: run.excludedFromTiming`
   ergänzen; `.limit(100)` → `.limit(300)`. Danach die Rennen anreichern:
   ```ts
   runs: runs.map((r) => ({ ...r, timingEligible: countsForTiming(r.status, r.mode, false) }));
   ```
4. **`overview` mit Zeitraum.** Signatur: `overview(db: Db, teacherId: string, p: ResolvedPeriod)`.
   Die Felder `runs14`, `tasks14`, `firstTry14` heißen jetzt `runs`, `tasks`, `firstTry` und
   beziehen sich auf den Zeitraum:
   ```ts
   const from = new Date(`${p.from}T00:00:00`).toISOString();
   const to = new Date(`${p.to}T23:59:59`).toISOString();
   const inPeriod = sql`r.started_at >= ${from}::timestamptz and r.started_at <= ${to}::timestamptz`;
   // runs: sql<number>`(select count(*)::int from run r where r.student_id = "student"."id" and r.status in ('finished','timeUp') and ${inPeriod})`
   // tasks, firstTry entsprechend
   ```
   `lastRun` und `openAssignments` bleiben wie sie sind.
5. **Mehrere Rennen eines Kindes mit einem Set** (für Phase 6):
   ```ts
   export async function runsForStudentSet(
   	db: Db,
   	teacherId: string,
   	studentId: string,
   	setId: string,
   	mode: RunMode | null
   ) {
   	const [s] = await db
   		.select({
   			id: student.id,
   			firstName: student.firstName,
   			lastName: student.lastName,
   			displayName: student.displayName
   		})
   		.from(student)
   		.where(and(eq(student.id, studentId), canSeeStudent(teacherId)));
   	if (!s) return null;
   	const [set] = await db
   		.select({ name: taskSet.name })
   		.from(taskSet)
   		.where(eq(taskSet.id, setId));
   	if (!set) return null;
   	const runs = await db
   		.select()
   		.from(run)
   		.where(
   			and(
   				eq(run.studentId, studentId),
   				eq(run.setId, setId),
   				ne(run.status, 'running'),
   				mode ? eq(run.mode, mode) : undefined
   			)
   		)
   		.orderBy(desc(run.startedAt))
   		.limit(50);
   	const events = runs.length
   		? await db
   				.select()
   				.from(answerEvent)
   				.where(
   					inArray(
   						answerEvent.runId,
   						runs.map((r) => r.id)
   					)
   				)
   				.orderBy(answerEvent.seq)
   		: [];
   	return {
   		student: s,
   		setName: set.name,
   		runs: runs.map((r) => ({
   			run: r,
   			events: withLabels(events.filter((e) => e.runId === r.id))
   		}))
   	};
   }

   /** Task text and solution for the table of a run. */
   export function withLabels(events: (typeof answerEvent.$inferSelect)[]) {
   	return events.map((e) => ({
   		...e,
   		label: formatOf(e.taskSnapshot).label1(e.taskSnapshot),
   		solution: formatOf(e.taskSnapshot).solution(e.taskSnapshot)
   	}));
   }
   ```
   (`ne` und `RunMode`/`ResolvedPeriod`/`countsForTiming` importieren.) In
   `src/routes/lehrkraft/auswertung/lauf/[id]/+page.server.ts` die bisherige `events.map(...)`
   durch `withLabels(d.events)` ersetzen.

### 3.4 Neue Datei `src/lib/server/services/timing.ts`

```ts
import { and, eq, gte, inArray, isNotNull, sql } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import { canSeeStudent } from './access';
import { ValidationError } from './accounts';
import { getSet, getSetItems } from './sets';
import { resolveSettings } from '#lib/domain/settings.ts';
import {
	TYPICAL_TIME_MONTHS,
	averageMs,
	inputCount,
	suggestTargetSeconds
} from '#lib/domain/timing.ts';

const { run, answerEvent, student } = schema;

/** SQL version of countsForTiming() (keep both in sync). */
const runCountsForTiming = sql`(${run.excludedFromTiming} = false and (${run.status} in ('finished','timeUp') or (${run.status} = 'failed' and ${run.mode} = 'flawless')))`;

/** Median time per input (ms) of each child over the last 12 months; children without data are missing. */
export async function typicalInputMs(
	db: Db,
	teacherId: string,
	studentIds: string[],
	now = new Date()
): Promise<Map<string, number>> {
	if (studentIds.length === 0) return new Map();
	const since = new Date(now);
	since.setMonth(since.getMonth() - TYPICAL_TIME_MONTHS);
	const rows = await db
		.select({
			studentId: run.studentId,
			ms: sql<number | string>`percentile_cont(0.5) within group (order by ${answerEvent.ms})`
		})
		.from(answerEvent)
		.innerJoin(run, eq(run.id, answerEvent.runId))
		.innerJoin(student, eq(student.id, run.studentId))
		.where(
			and(
				canSeeStudent(teacherId),
				inArray(run.studentId, studentIds),
				gte(run.startedAt, since),
				runCountsForTiming,
				eq(answerEvent.kind, 'answer'),
				eq(answerEvent.correct, true),
				isNotNull(answerEvent.ms)
			)
		)
		.groupBy(run.studentId);
	return new Map(rows.map((r) => [r.studentId, Math.round(Number(r.ms))]));
}

/** Takes a run out of the time evaluation (or back in). */
export async function setRunTimingExcluded(
	db: Db,
	teacherId: string,
	runId: string,
	excluded: boolean
) {
	const [r] = await db
		.select({ id: run.id })
		.from(run)
		.innerJoin(student, eq(student.id, run.studentId))
		.where(and(eq(run.id, runId), canSeeStudent(teacherId)));
	if (!r) throw new ValidationError('Rennen nicht gefunden.');
	await db.update(run).set({ excludedFromTiming: excluded }).where(eq(run.id, runId));
}

/** Inputs and tasks of one race with the set (all rounds). */
export async function setWorkload(db: Db, teacherId: string, setId: string) {
	const set = await getSet(db, teacherId, setId);
	if (!set) throw new ValidationError('Set nicht gefunden.');
	const items = await getSetItems(db, setId);
	const rounds = resolveSettings({ set: set.settings }).values.rounds;
	return {
		inputs: inputCount(items.map((i) => i.task.content)) * rounds,
		tasks: items.length * rounds
	};
}

/** Suggested target time (s) per child: own typical time ('each') or the average ('same'). */
export async function suggestTargets(
	db: Db,
	teacherId: string,
	setId: string,
	studentIds: string[],
	targetMode: 'each' | 'same'
): Promise<Record<string, number>> {
	const { inputs, tasks } = await setWorkload(db, teacherId, setId);
	const typical = await typicalInputMs(db, teacherId, studentIds);
	if (targetMode === 'same') {
		const t = suggestTargetSeconds(
			averageMs(studentIds.map((id) => typical.get(id))),
			inputs,
			tasks
		);
		return Object.fromEntries(studentIds.map((id) => [id, t]));
	}
	return Object.fromEntries(
		studentIds.map((id) => [id, suggestTargetSeconds(typical.get(id) ?? null, inputs, tasks)])
	);
}
```

### 3.5 Servertests (`tests/unit/services.test.ts`)

1. Bestehende Tests anpassen:
   - Zeile mit `overview(db, t)` → `overview(db, t, resolvePeriod({ kind: 'last7' }, todayBerlin()))`
     und Erwartung `toMatchObject({ runs: 1, tasks: 3, firstTry: 2 })`.
   - `overview(db, other)` (Teilen-Test) ebenso mit Zeitraum.
   - Test „decomposed tasks in a race“: `expect(report.medianMs).toBe(3000)` →
     `toBe(1000)` (drei Eingaben à 1000 ms).
   - Im 5er-Reihe-Test ergänzen: `expect(report.medianMs).toBe(800)` (richtige Eingaben
     1000, 800, 800; die falsche Eingabe zählt nicht).
2. Neuer `describe('time per input')`:
   - Ein Rennen normal beenden (Eingaben 1000/2000/3000 ms) → `typicalInputMs` = 2000.
   - Ein zweites Rennen abbrechen (`{ type: 'abort' }`) mit Eingabe 9000 ms → Wert bleibt 2000.
   - Fehlerfrei-Rennen mit einer richtigen Eingabe (4000 ms) und dann einer falschen
     (Motorschaden) → zählt mit (Median aus 1000, 2000, 3000, 4000 = 2500).
   - `setRunTimingExcluded(db, t, runId, true)` für das Fehlerfrei-Rennen → wieder 2000; auch
     `studentReport(...).medianMs` = 2000; `studentReport(...).runs` enthält
     `excludedFromTiming: true`.
   - Andere Lehrkraft ohne Zugriff → `setRunTimingExcluded` wirft `ValidationError`.
   - `suggestTargets(db, t, setId, [kid], 'each')` mit 3 Aufgaben ohne Zerlegung →
     `Math.ceil(2000 * 3 * 1.1 / 1000)` = 7 → Minimum **10**. Mit einem zweiten Kind ohne Daten
     und `'each'` → zweites Kind bekommt `defaultTargetSeconds(3)` = 30; mit `'same'` → beide 10.
3. Preferences: `updatePreferences(db, t, { evaluationPeriod: { kind: 'range', from: '2026-11-01', to: 'today' } })`,
   danach `updatePreferences(db, t, { headingOrder: [] })` → `getPreferences` liefert den
   Zeitraum unverändert.

**Abnahme:** `npm run check`, `npm test`, `npm run lint` grün.

**Commit:** `Evaluation: median time per input, timing exclusion of runs, saved evaluation period`

---

## Phase 4 – Seite „Auswertung“ ersetzt „Übersicht“ (W1, W2, W3)

### 4.1 Komponente `src/lib/components/PeriodPicker.svelte` (neu)

```svelte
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
```

### 4.2 Server `src/routes/lehrkraft/auswertung/+page.server.ts`

```ts
export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	const { choice, period } = await loadPeriod(teacherId);
	const [students, groups, sets] = await Promise.all([
		overview(db(), teacherId, period),
		listGroups(db(), teacherId),
		listSets(db(), teacherId)
	]);
	return { students, groups, setCount: sets.length, choice, period };
};

export const actions: Actions = { period: savePeriod };
```

### 4.3 Seite `src/routes/lehrkraft/auswertung/+page.svelte`

Aufbau von oben nach unten:

1. `<h1>Auswertung</h1>`
2. Kasten „Erste Schritte“ aus `src/routes/lehrkraft/+page.svelte` **unverändert übernehmen**
   (Bedingung `data.students.length === 0 || data.setCount === 0`).
3. `<PeriodPicker choice={data.choice} period={data.period} error={form?.periodError} />`
   (`let { data, form }: PageProps = $props();`)
4. Untergruppen-Filter „Anzeigen“ und Abschnitte je Klasse **genau wie in
   `src/routes/lehrkraft/kinder/+page.svelte`** (`subgroups`, `filter`, `shown`,
   `sectionsByClass(shown, data.groups)`, Überschrift `<h2 class="class-name">`).
5. Je Abschnitt eine Tabelle mit den bisherigen Spalten plus „Offene Zuweisungen“:
   Auswahl-Checkbox (Export) · Kind · Rennen · Aufgaben · Sofort richtig · Offene Zuweisungen ·
   Zuletzt geübt · „Details“-Knopf. Werte: `s.runs`, `s.tasks`,
   `s.tasks ? pct(s.firstTry / s.tasks) : '–'`, `s.openAssignments`, `dateTime(s.lastRun)`.
   Spaltenüberschrift „Rennen“ ohne „(14 Tage)“.
6. Export-Formular wie bisher; die Datumsfelder mit dem Zeitraum vorbelegen:
   `value={data.period.from}` bzw. `value={data.period.to}`.

### 4.4 Übersicht entfernen, Navigation

1. `src/routes/lehrkraft/+page.svelte` **löschen**.
2. `src/routes/lehrkraft/+page.server.ts` ersetzen durch:
   ```ts
   import { redirect } from '@sveltejs/kit';
   import type { PageServerLoad } from './$types';
   import { requireTeacher } from '#lib/server/auth/guard.ts';

   export const load: PageServerLoad = async (event) => {
   	requireTeacher(event);
   	redirect(307, '/lehrkraft/auswertung');
   };
   ```
   Die Weiterleitungen nach Login/Setup (`'/lehrkraft'`) bleiben unverändert.
3. `src/routes/lehrkraft/+layout.svelte`, `nav`:
   ```ts
   { href: '/lehrkraft/auswertung', label: 'Auswertung' },
   { href: '/lehrkraft/zuweisungen', label: 'Zuweisungen' },
   { href: '/lehrkraft/kinder', label: 'Kinder' },
   { href: '/lehrkraft/sets', label: 'Aufgabensets' },
   ...admin, Konto wie bisher
   ```
   Achtung: `/lehrkraft/zuweisungen/[id]` (Zuweisung bearbeiten) markiert damit ebenfalls
   „Zuweisungen“ als aktiv – das ist gewollt. Die Seite `/lehrkraft/zuweisungen` selbst entsteht
   in Phase 6; bis dahin führt der Link auf 404 (nur zwischen den Commits).
4. E2E: In `tests/e2e/helpers.ts` (Login) und `tests/e2e/flow.e2e.ts` (zwei Stellen nach dem
   Login der Lehrkraft) `getByRole('heading', { name: /Hallo/ })` ersetzen durch
   `getByRole('heading', { name: 'Auswertung', exact: true })`. **Nicht** die Stellen mit
   `Hallo ${kidName}!` / `Hallo Testkind!` (das ist die Kinderseite).

**Abnahme:** Nach dem Login landet die Lehrkraft auf „Auswertung“; Kinder erscheinen nach Klassen
wie auf „Kinder“; Zeitraum „letzte 7 Tage“ wählen → Seite neu laden / ab- und anmelden → weiter
„letzte 7 Tage“. „Frei wählen“ mit „bis heute“ speichert `to: 'today'`.
`npm run test:e2e` grün.

**Commit:** `Teacher: evaluation replaces the overview, grouped by class, saved period`

---

## Phase 5 – Lernstand eines Kindes (W3, W4, W5, W9)

**Dateien:** `src/routes/lehrkraft/kinder/[id]/auswertung/+page.server.ts`, `+page.svelte`

### 5.1 Server

```ts
export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	if (!isUuid(event.params.id)) error(404, 'Nicht gefunden');
	const s = await getStudent(db(), teacherId, event.params.id);
	if (!s) error(404, 'Nicht gefunden');
	const { choice, period } = await loadPeriod(teacherId);
	const [report, typical] = await Promise.all([
		studentReport(db(), teacherId, s.id, period),
		typicalInputMs(db(), teacherId, [s.id])
	]);
	const recentFrom = addDays(period.to, -6);
	return {
		student: { id: s.id, firstName: s.firstName, lastName: s.lastName, displayName: s.displayName },
		choice,
		period,
		recentFrom,
		typicalMs: typical.get(s.id) ?? null,
		report: {
			...report,
			runs: report.runs.map((r) => ({ ...r, recent: todayBerlin(r.startedAt) >= recentFrom }))
		}
	};
};

export const actions: Actions = {
	period: savePeriod,
	timing: async (event) => {
		const teacherId = requireTeacher(event);
		const form = await event.request.formData();
		const runId = str(form, 'runId');
		if (!isUuid(runId)) return;
		return guarded(() =>
			setRunTimingExcluded(db(), teacherId, runId, str(form, 'excluded') === '1')
		);
	}
};
```

Die bisherige Auswertung von `from`/`to` aus der URL entfällt.

### 5.2 Seite – neue Reihenfolge

1. Zurück-Link, Überschrift „Lernstand: …“ mit CSV-/Druck-Knöpfen (unverändert). `exportHref`
   nutzt jetzt immer `data.period.from` und `data.period.to`.
2. `print-only`-Zeile: `Zeitraum: {date(data.period.from)} – {date(data.period.to)} · erstellt am …`
3. Altes GET-Formular `.period` **ersetzen** durch
   `<PeriodPicker choice={data.choice} period={data.period} error={form?.periodError} />`
   (`let { data, form }: PageProps = $props();`; die CSS-Regeln `.period` der Seite entfernen).
4. **Abschnitt „Rennen“ direkt danach** (aus dem `{:else}`-Zweig heraus nach oben verschieben,
   er erscheint also auch, wenn `r.tasks === 0` ist; ohne Rennen: „Keine Rennen im Zeitraum.“):
   - Zustand: `let showAll = $state(false);`
     `const recentRuns = $derived(r.runs.filter((x) => x.recent));`
     `const olderCount = $derived(r.runs.length - recentRuns.length);`
     `const shownRuns = $derived(showAll ? r.runs : recentRuns);`
   - Überschrift: `<h2>Rennen</h2>` und darunter klein:
     „Letzte 7 Tage (seit {date(data.recentFrom)})“ bzw. bei `showAll` „Alle Rennen im Zeitraum“.
   - Wenn `recentRuns.length === 0 && !showAll`: „In den letzten 7 Tagen keine Rennen.“
   - Tabelle wie bisher über `shownRuns`, zusätzliche letzte Spalte „Zeitwertung“
     (Klasse `no-print`):
     ```svelte
     <td class="no-print">
     	{#if run.timingEligible}
     		<form method="POST" action="?/timing" use:enhance>
     			<input type="hidden" name="runId" value={run.id} />
     			<input type="hidden" name="excluded" value={run.excludedFromTiming ? '0' : '1'} />
     			<button class="btn small"
     				>{run.excludedFromTiming ? 'wieder werten' : 'aus Wertung nehmen'}</button
     			>
     		</form>
     	{:else}
     		<span class="muted small" title="Abgebrochene Rennen zählen nicht für die Zeit."
     			>zählt nicht</span
     		>
     	{/if}
     </td>
     ```
     Zeilen mit `run.excludedFromTiming` bekommen `class:muted` und hinter der Dauer
     `<span class="tag">nicht gewertet</span>`.
   - Unter der Tabelle, nur wenn `olderCount > 0`:
     `<button type="button" class="btn small" aria-expanded={showAll} onclick={() => (showAll = !showAll)}>`
     Text: `showAll ? 'Nur letzte 7 Tage' : `Ältere Rennen anzeigen (${olderCount})``.
   - Kleiner Hinweis unter der Tabelle: „Rennen mit unrealistischer Zeit (z. B. Pause) kannst du
     aus der Wertung nehmen. Sie zählen dann nicht für die typische Zeit pro Eingabe und den
     Zielzeit-Vorschlag.“
5. Danach wie bisher: `{#if r.tasks === 0}` … Kennzahlen, „Auf einen Blick“, „Nach Aufgabenart“,
   Fehler, Verlauf.
6. Kennzahl umbenennen: „typische Antwortzeit (Median)“ → **„typische Zeit pro Eingabe
   (Median)“**. Darunter klein (nur wenn `data.typicalMs !== null`):
   „letzte 12 Monate: {seconds(data.typicalMs)} (für den Zielzeit-Vorschlag)“.
7. Tabelle „Nach Aufgabenart“: Spaltenkopf „Antwortzeit (Median)“ → „Zeit pro Eingabe (Median)“.
8. Den Hinweistext in „Auf einen Blick“ ergänzen: „Die Zeit zählt je mit dem Haken bestätigter
   Eingabe (bei Zerlegungsaufgaben jeder Schritt einzeln).“

**Abnahme:** Rennen stehen direkt unter dem Zeitraum; bei „letzte 14 Tage“ erscheinen nur die
der letzten 7 Tage, „Ältere Rennen anzeigen“ klappt den Rest auf. „Aus Wertung nehmen“ ändert die
Kennzahl „typische Zeit pro Eingabe“ (sofern das Rennen im Zeitraum liegt). Ein abgebrochenes
Rennen zeigt „zählt nicht“. Zeitraum hier ändern → auch die Auswertungs-Übersicht zeigt ihn.

**Commit:** `Child report: races first with the last 7 days, timing exclusion, time per input`

---

## Phase 6 – Seite „Zuweisungen“ (W6, W7)

### 6.1 Reine Logik `src/lib/domain/assignmentOverview.ts` (neu)

```ts
import type { RunMode } from './modes';

export interface RunCell {
	runs: number;
	bestStars: number | null;
}

export interface AssignmentLite {
	studentId: string;
	setId: string;
	setName: string;
	setOwner: string;
	setArchived: boolean;
	archived: boolean;
	createdAt: Date;
}

export interface RunAggregate {
	studentId: string;
	setId: string;
	mode: RunMode;
	runs: number;
	bestStars: number | null;
	lastRunAt: Date | null;
}

export interface StudentSetRow {
	setId: string;
	setName: string;
	/** The set belongs to the teacher (link to the set page). */
	setEditable: boolean;
	/** All assignments of this set to the child are finished (or the set is archived). */
	archived: boolean;
	/** Latest assignment of this set to the child. */
	assignedAt: Date;
	lastRunAt: Date | null;
	byMode: Partial<Record<RunMode, RunCell>>;
	/** All race modes together. */
	total: RunCell;
}

export interface GroupSetRow {
	setId: string;
	setName: string;
	setEditable: boolean;
	archived: boolean;
	assignedAt: Date;
	/** Per member; null = the set is not assigned to this child. */
	cells: Record<string, RunCell | null>;
}

const maxOrNull = (a: number | null, b: number | null) =>
	a === null ? b : b === null ? a : Math.max(a, b);

/** One row per child and set, newest assignment first. */
export function buildStudentRows(
	teacherId: string,
	assignments: AssignmentLite[],
	aggregates: RunAggregate[]
): Record<string, StudentSetRow[]> {
	const rows = new Map<string, StudentSetRow & { studentId: string }>();
	for (const a of assignments) {
		const key = `${a.studentId}|${a.setId}`;
		const done = a.archived || a.setArchived;
		const r = rows.get(key);
		if (!r) {
			rows.set(key, {
				studentId: a.studentId,
				setId: a.setId,
				setName: a.setName,
				setEditable: a.setOwner === teacherId,
				archived: done,
				assignedAt: a.createdAt,
				lastRunAt: null,
				byMode: {},
				total: { runs: 0, bestStars: null }
			});
		} else {
			if (a.createdAt > r.assignedAt) r.assignedAt = a.createdAt;
			if (!done) r.archived = false;
		}
	}
	for (const g of aggregates) {
		const r = rows.get(`${g.studentId}|${g.setId}`);
		if (!r) continue;
		r.byMode[g.mode] = { runs: g.runs, bestStars: g.bestStars };
		r.total = { runs: r.total.runs + g.runs, bestStars: maxOrNull(r.total.bestStars, g.bestStars) };
		if (g.lastRunAt && (!r.lastRunAt || g.lastRunAt > r.lastRunAt)) r.lastRunAt = g.lastRunAt;
	}
	const out: Record<string, StudentSetRow[]> = {};
	for (const { studentId, ...row } of rows.values()) (out[studentId] ??= []).push(row);
	for (const list of Object.values(out))
		list.sort((x, y) => y.assignedAt.getTime() - x.assignedAt.getTime());
	return out;
}

/** Sets of a group: every set assigned to at least one member, newest assignment first. */
export function groupSetRows(
	rowsByStudent: Record<string, StudentSetRow[]>,
	memberIds: string[]
): GroupSetRow[] {
	const sets = new Map<string, GroupSetRow>();
	for (const id of memberIds) {
		for (const r of rowsByStudent[id] ?? []) {
			let g = sets.get(r.setId);
			if (!g) {
				g = {
					setId: r.setId,
					setName: r.setName,
					setEditable: r.setEditable,
					archived: true,
					assignedAt: r.assignedAt,
					cells: Object.fromEntries(memberIds.map((m) => [m, null]))
				};
				sets.set(r.setId, g);
			}
			if (r.assignedAt > g.assignedAt) g.assignedAt = r.assignedAt;
			if (!r.archived) g.archived = false;
			g.cells[id] = r.total;
		}
	}
	return [...sets.values()].sort((x, y) => y.assignedAt.getTime() - x.assignedAt.getTime());
}
```

**Tests** `src/lib/domain/assignmentOverview.test.ts`:

- Zwei Zuweisungen desselben Sets an ein Kind → eine Zeile, `assignedAt` = neuere, `archived`
  nur `true`, wenn beide beendet sind.
- Aggregate zweier Rennarten → `byMode` je Rennart, `total.runs` = Summe, `total.bestStars` = Max,
  `bestStars: null` in allen → `null`.
- Sortierung neueste zuerst.
- `setEditable` nur bei eigener Lehrkraft.
- `groupSetRows`: Set nur bei Kind A zugewiesen → Zelle B `null`; Reihenfolge nach neuester
  Zuweisung über alle Mitglieder.

### 6.2 Service `src/lib/server/services/assignmentOverview.ts` (neu)

```ts
export async function assignmentOverview(db: Db, teacherId: string) {
	const assignments = await db
		.select({
			studentId: assignment.studentId,
			setId: taskSet.id,
			setName: taskSet.name,
			setOwner: taskSet.teacherId,
			setArchived: taskSet.archived,
			archived: assignment.archived,
			createdAt: assignment.createdAt
		})
		.from(assignment)
		.innerJoin(taskSet, eq(taskSet.id, assignment.setId))
		.innerJoin(student, eq(student.id, assignment.studentId))
		.where(canSeeStudent(teacherId));
	const aggregates = await db
		.select({
			studentId: run.studentId,
			setId: run.setId,
			mode: run.mode,
			runs: sql<number>`count(*)::int`,
			bestStars: sql<number | null>`max(${run.stars})`,
			lastRunAt: sql<string | null>`max(${run.startedAt})`
		})
		.from(run)
		.innerJoin(student, eq(student.id, run.studentId))
		.where(and(canSeeStudent(teacherId), ne(run.status, 'running')))
		.groupBy(run.studentId, run.setId, run.mode);
	return buildStudentRows(
		teacherId,
		assignments,
		aggregates.map((g) => ({
			...g,
			bestStars: g.bestStars === null ? null : Number(g.bestStars),
			lastRunAt: g.lastRunAt ? new Date(g.lastRunAt) : null
		}))
	);
}
```

Servertest in `tests/unit/services.test.ts`: Set zuweisen, je ein Rennen „Normal“ (beendet) und
„Fehlerfrei“ (Motorschaden) fahren → `byMode.normal.runs === 1`, `byMode.flawless.runs === 1`,
`total.runs === 2`, `lastRunAt` gesetzt; Kind einer fremden Lehrkraft erscheint nicht.

### 6.3 Komponente `src/lib/components/RunEvents.svelte` (neu)

Aus `src/routes/lehrkraft/auswertung/lauf/[id]/+page.svelte` herauslösen:

- Props: `run` (Objekt mit `startedAt, mode, status, durationMs, stars, firstTryCorrect,
tasksTotal`), `events` (Ergebnis von `withLabels`).
- Inhalt: die `<p>`-Zeile (Datum · Rennart · Status · Dauer · Sterne · „x von y sofort richtig“)
  und die komplette Tabelle inkl. Stil `tr.ok td:nth-child(4)`.
- `lauf/[id]/+page.svelte` nutzt danach `<RunEvents run={r} events={data.events} />`; Überschrift,
  Zurück-Link und „Einstellungen in diesem Rennen“ bleiben in der Seite.

### 6.4 Seite mit mehreren Durchgängen `src/routes/lehrkraft/auswertung/laeufe/[studentId]/[setId]/`

`+page.server.ts`:

```ts
export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	const { studentId, setId } = event.params;
	if (!isUuid(studentId) || !isUuid(setId)) error(404, 'Nicht gefunden');
	const m = event.url.searchParams.get('mode');
	const mode = RUN_MODES.includes(m as RunMode) ? (m as RunMode) : null;
	const d = await runsForStudentSet(db(), teacherId, studentId, setId, mode);
	if (!d) error(404, 'Nicht gefunden');
	return { ...d, mode };
};
```

`+page.svelte`:

- `<p><a href="/lehrkraft/zuweisungen">← Zuweisungen</a></p>`
- `<h1>{data.setName} – {fullName(data.student)}</h1>`, darunter klein
  `{data.mode ? MODE_LABEL[data.mode] : 'Alle Rennarten'} · {data.runs.length} Durchgang/Durchgänge`
- `{#each data.runs as x (x.run.id)}` je eine `<section class="card stack">` mit
  `<RunEvents run={x.run} events={x.events} />` und einem kleinen Link
  „Einzelansicht“ → `/lehrkraft/auswertung/lauf/{x.run.id}`.
- Ohne Rennen: „Noch keine Durchgänge.“

### 6.5 Seite `src/routes/lehrkraft/zuweisungen/+page.server.ts` / `+page.svelte` (neu)

Server:

```ts
export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	const [students, groups, rows] = await Promise.all([
		listStudents(db(), teacherId),
		listGroups(db(), teacherId),
		assignmentOverview(db(), teacherId)
	]);
	return { students, groups, rows };
};
```

Seite (Aufbau):

1. `<h1>Zuweisungen</h1>` und Hinweis: „Klicke auf ein Kind oder eine Gruppe, um die
   zugewiesenen Sets zu sehen. Die neuesten Zuweisungen stehen oben.“
2. Zustand der aufgeklappten Einträge: `let openKeys = $state<string[]>([])` mit
   `toggle(key)` wie in `src/routes/lehrkraft/sets/+page.svelte`. Schlüssel: `s:<studentId>`
   bzw. `g:<groupId>`. Damit der Zustand beim Zurückkommen von einer Detailseite erhalten bleibt:
   ```ts
   import type { Snapshot } from './$types';
   export const snapshot: Snapshot<string[]> = {
   	capture: () => openKeys,
   	restore: (v) => (openKeys = v)
   };
   ```
3. Abschnitte `sectionsByClass(data.students, data.groups)`:
   - Ist `sec.key` eine Klassen-ID (nicht `'all'`/`'none'`): Überschrift als Aufklapp-Button
     (gleicher Stil `.fold`/`.arrow` wie auf der Set-Seite) „▸ {sec.name} · Gruppenübersicht“ →
     Schlüssel `g:<sec.key>`. Bei `'none'`/`'all'` nur Text-Überschrift (bzw. keine).
   - Darunter je Kind ein Aufklapp-Button „▸ {fullName(s)} · {n} Sets“ (n =
     `(data.rows[s.id] ?? []).length`) → Schlüssel `s:<id>`. Kinder ohne Zuweisungen:
     Button deaktiviert, Text „keine Zuweisungen“.
4. Danach, falls Untergruppen existieren: `<h2>Untergruppen</h2>` und je Untergruppe ein
   Aufklapp-Button „▸ {g.name} ({g.memberIds.length})“ → `g:<id>`.
5. **Tabelle eines Kindes** (nur wenn offen), Spalten: Set · Normal · Fehlerfrei · Bestzeit jagen ·
   Gegen die Zeit · Zuletzt bearbeitet (Spaltenköpfe aus `MODE_LABEL` in der Reihenfolge
   `['normal', 'flawless', 'record', 'time']`).
   - Set-Zelle: `<span class="muted small">Set</span>` + Name; Name als Link auf
     `/lehrkraft/sets/{row.setId}`, wenn `row.setEditable`, sonst Text. Bei `row.archived`
     zusätzlich `<span class="tag">beendet</span>` und Zeile `class:muted`.
   - Rennart-Zelle: wenn `cell && cell.runs > 0`:
     `<a class="cell" href="/lehrkraft/auswertung/laeufe/{studentId}/{row.setId}?mode={m}"><span>{cell.runs}×</span><span class="stars">{stars(cell.bestStars ?? 0)}</span></a>`,
     sonst `<span aria-label="noch nicht gefahren">—</span>`.
   - Zuletzt bearbeitet: `dateTime(row.lastRunAt)`.
6. **Tabelle einer Gruppe** (nur wenn offen): `const gRows = groupSetRows(data.rows, group.memberIds)`.
   Spalten: Set · je Mitglied eine Spalte (Kopf `fullName`, Reihenfolge wie `data.students`).
   - Zelle `null`: `<span class="muted small">nicht zugewiesen</span>`
   - `runs === 0`: `—`
   - sonst Link `/lehrkraft/auswertung/laeufe/{memberId}/{setId}` (ohne `mode`) mit
     „{runs}×“ und Sternen wie oben.
   - Keine Spalte „Zuletzt bearbeitet“. Gruppe ohne Sets: „Dieser Gruppe sind noch keine Sets
     zugewiesen.“
7. Stil: `.cell { display: inline-flex; flex-direction: column; text-decoration: none; }`,
   Tabellen in `.table-wrap` (breite Gruppen scrollen waagrecht).

**Abnahme:** Navigation „Zuweisungen“ zeigt Klassen mit Kindern; Klick auf ein Kind zeigt seine
Sets (neueste oben) mit „1× ★★☆“ bzw. „—“; Klick auf Set-Namen öffnet die Set-Seite; Klick auf
Sterne öffnet alle Durchgänge dieser Rennart untereinander (neuester oben). Klick auf die Klasse
zeigt eine Spalte je Kind mit zusammengefasster Anzahl/Bestleistung; Klick darauf zeigt alle
Durchgänge aller Rennarten. Zurück-Navigation behält die aufgeklappten Einträge.

**Commit:** `Teacher: assignments page per child and group with runs per race mode`

---

## Phase 7 – Zielzeit-Vorschlag nach typischer Zeit pro Eingabe (W8)

### 7.1 `assign()` mit Zielzeit je Kind (`src/lib/server/services/sets.ts`)

1. Eingabe erweitern: `targetTimes?: Record<string, number>; // seconds per child (overrides settings.targetTime)`
2. Umbau (Reihenfolge beachten: erst Kinder prüfen, dann Rennarten):
   ```ts
   const base = sanitizeLayer(input.settings ?? {});
   const set = await getSet(db, teacherId, input.setId);
   if (!set) throw new ValidationError('Set nicht gefunden.');
   const startsOn = cleanDate(input.startsOn);
   const endsOn = cleanDate(input.endsOn);
   if (startsOn && endsOn && startsOn > endsOn)
   	throw new ValidationError('Das Ende liegt vor dem Beginn.');
   const ids = [...new Set(input.studentIds)];
   if (ids.length === 0) throw new ValidationError('Bitte mindestens ein Kind auswählen.');
   // (Prüfung "owned" wie bisher)
   const layerFor = (id: string): SettingsLayer => {
   	const t = input.targetTimes?.[id];
   	return t === undefined ? base : sanitizeLayer({ ...base, targetTime: t });
   };
   const minTarget = Math.min(...ids.map((id) => layerFor(id).targetTime ?? 0));
   const modes =
   	input.modes === undefined
   		? ([...RUN_MODES].filter((m) => m !== 'time' || minTarget > 0) as RunMode[])
   		: requireModes(input.modes, minTarget);
   await db.insert(assignment).values(
   	ids.map((studentId) => ({
   		setId: input.setId,
   		studentId,
   		startsOn,
   		endsOn,
   		modes,
   		settings: layerFor(studentId)
   	}))
   );
   ```
3. Servertest: `assign(db, t, { setId, studentIds: [a, b], modes: ['normal', 'time'], targetTimes: { [a]: 40, [b]: 55 } })`
   → beide Zuweisungen haben die jeweilige `settings.targetTime`; mit `targetTimes: { [a]: 40, [b]: 0 }`
   → `ValidationError` „Zielzeit“.

### 7.2 Komponente `src/lib/components/DurationInput.svelte` (neu)

```svelte
<script lang="ts">
	interface Props {
		/** Seconds. */
		value: number;
		onchange: (seconds: number) => void;
		/** Prefix for the labels, e.g. the child's name. */
		label: string;
	}

	let { value, onchange, label }: Props = $props();
	const minutes = $derived(Math.floor(value / 60));
	const secs = $derived(value % 60);
	const num = (e: Event) =>
		Math.max(0, Math.floor(Number((e.currentTarget as HTMLInputElement).value) || 0));
</script>

<span class="duration">
	<label class="unit">
		<input
			type="number"
			min="0"
			max="120"
			value={minutes}
			aria-label="{label}: Minuten"
			oninput={(e) => onchange(num(e) * 60 + secs)}
		/>
		Min
	</label>
	<label class="unit">
		<input
			type="number"
			min="0"
			max="59"
			value={secs}
			aria-label="{label}: Sekunden"
			oninput={(e) => onchange(minutes * 60 + Math.min(59, num(e)))}
		/>
		Sek
	</label>
</span>

<style>
	.duration {
		display: inline-flex;
		gap: var(--space-2);
	}
	.unit {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.unit input {
		width: 4.5rem;
	}
</style>
```

### 7.3 `src/lib/components/ModePicker.svelte`

1. Neue Props (beide optional, damit bestehende Aufrufe weiter funktionieren):
   ```ts
   /** Inputs confirmed with the tick in one pass through the set (decomposed tasks: per step). */
   inputCount?: number;
   /** Children the set goes to, with their typical time per input in ms (null = no data yet). */
   kids?: { id: string; name: string; typicalMs: number | null }[];
   ```
   Destrukturierung: `inputCount = 0, kids = []`.
2. Die lokale Funktion `suggest()` entfernen; stattdessen aus `#lib/domain/timing.ts`
   `averageMs`, `suggestTargetSeconds` importieren, `seconds` aus `#lib/format.ts`.
3. Abgeleitete Werte:
   ```ts
   const runTasks = $derived(taskCount * rounds);
   const runInputs = $derived((inputCount || taskCount) * rounds);
   const many = $derived(kids.length >= 2);
   let targetMode = $state<'each' | 'same'>('each');
   const groupMs = $derived(
   	many ? averageMs(kids.map((k) => k.typicalMs)) : (kids[0]?.typicalMs ?? null)
   );
   const suggestion = $derived(suggestTargetSeconds(groupMs, runInputs, runTasks));
   const suggestFor = (k: { typicalMs: number | null }) =>
   	suggestTargetSeconds(k.typicalMs, runInputs, runTasks);
   let perKid = $state<Record<string, number>>({});
   const kidTarget = (k: { id: string; typicalMs: number | null }) => perKid[k.id] ?? suggestFor(k);
   ```
4. Das gemeinsame Feld folgt dem Vorschlag, bis die Lehrkraft selbst etwas einträgt:
   ```ts
   // svelte-ignore state_referenced_locally
   let touched = $state(!!targetTime);
   $effect(() => {
   	if (!touched) set(suggestion);
   });
   ```
   `startTarget` wird zu `targetTime || 0` (der Effekt füllt den Vorschlag ein). In den beiden
   Zahlenfeldern `oninput={() => (touched = true)}` ergänzen, in den Schnellknöpfen
   `onclick={() => { touched = true; set(q); }}`, der Link „übernehmen“ setzt `touched = false`.
5. Bereich „Zielzeit“ (innerhalb `{#if m === 'time' && timeChecked}`):
   - Wenn `many`: zwei Radios `name="targetMode"` mit `bind:group={targetMode}`:
     „für jedes Kind einzeln (nach seiner typischen Zeit)“ (`each`) und
     „für alle gleich (Durchschnitt der Kinder)“ (`same`).
   - Wenn `!many || targetMode === 'same'`: bisherige Minuten/Sekunden-Felder, Schnellknöpfe und
     `<input type="hidden" name="s.targetTime" value={total} />`. Ist `many`, zusätzlich nichts
     weiter (das Radio liefert `targetMode=same`).
   - Wenn `many && targetMode === 'each'`: Tabelle
     | Kind | typische Zeit pro Eingabe | Zielzeit |
     je Kind: `k.name`, `k.typicalMs === null ? 'noch keine Daten' : seconds(k.typicalMs)`,
     `<DurationInput value={kidTarget(k)} label={k.name} onchange={(v) => (perKid[k.id] = v)} />`
     und `<input type="hidden" name="t.{k.id}" value={kidTarget(k)} />`.
     Darunter Link „Alle Vorschläge übernehmen“ → `perKid = {}`.
     Warnung „Bitte eine Zielzeit eintragen.“, wenn ein `kidTarget(k) === 0`.
6. Vorschlagstext (gemeinsames Feld) – genau eine der drei Varianten:
   - `groupMs !== null && !many`: „Vorschlag für {runInputs} Eingaben ({seconds(groupMs)} pro
     Eingabe bei {kids[0].name}, + 10 %): {clock(suggestion * 1000)} übernehmen“
   - `groupMs !== null && many`: „Vorschlag für {runInputs} Eingaben (Durchschnitt
     {seconds(groupMs)} pro Eingabe, + 10 %): … übernehmen“
   - sonst: „Vorschlag für {runTasks} Aufgaben (ca. 12 s pro Aufgabe, noch keine Messwerte):
     … übernehmen“
     Die Bedingung `{#if suggestion > 0}` bleibt.
7. Den Satz in der Legende ergänzen (klein): „Eine Eingabe ist alles, was das Kind mit dem Haken
   bestätigt; abgebrochene Rennen zählen nicht.“

### 7.4 Set-Seite `src/routes/lehrkraft/sets/[id]/`

1. `+page.server.ts`, `load`: zusätzlich
   ```ts
   const typical = await typicalInputMs(db(), teacherId, students.map((s) => s.id));
   // im return:
   inputCount: inputCount(items.map((i) => i.task.content)),
   typical: Object.fromEntries(typical),
   ```
2. Action `assign`:
   ```ts
   const studentIds = strs(form, 'studentId').filter(isUuid);
   const targetTimes =
   	str(form, 'targetMode') === 'each'
   		? Object.fromEntries(studentIds.map((id) => [id, Math.max(0, Math.round(Number(str(form, `t.${id}`)) || 0))]))
   		: undefined;
   await assign(db(), teacherId, { setId: event.params.id, studentIds, startsOn: …, endsOn: …, settings: layerFromForm(form), modes: cleanModes(strs(form, 'mode')), targetTimes });
   ```
3. `+page.svelte`:
   ```ts
   const kids = $derived(
   	selectedStudents.flatMap((id) => {
   		const s = data.students.find((x) => x.id === id);
   		return s ? [{ id, name: fullName(s), typicalMs: data.typical[id] ?? null }] : [];
   	})
   );
   ```
   `<ModePicker taskCount={data.items.length} inputCount={data.inputCount} rounds={forAssignment.values.rounds} {kids} />`

### 7.5 Zuweisung bearbeiten `src/routes/lehrkraft/zuweisungen/[id]/`

1. `load`: `const items = await getSetItems(db(), a.set.id);` → `taskCount: items.length`,
   `inputCount: inputCount(items.map((i) => i.task.content))`,
   `typicalMs: (await typicalInputMs(db(), teacherId, [a.student.id])).get(a.student.id) ?? null`.
2. ModePicker zusätzlich: `inputCount={data.inputCount}`
   `kids={[{ id: a.student.id, name: fullName(a.student), typicalMs: data.typicalMs }]}`.
   (Ein Kind → kein Radio, das gespeicherte `targetTime` bleibt stehen, weil `touched` dann
   `true` ist.)

**Abnahme:** Kind mit Messwerten (z. B. 2,0 s pro Eingabe) auswählen, Set mit 10 Aufgaben ohne
Zerlegung → Zielzeit 0:22 vorbelegt. Mit Zerlegung (3 Eingaben pro Aufgabe) → 30 Eingaben →
1:06. Zwei Kinder auswählen → Tabelle mit je eigenem Vorschlag; „für alle gleich“ → Durchschnitt.
Zuweisen → in „Zuweisung bearbeiten“ steht die jeweilige Zielzeit des Kindes.

**Commit:** `Assignments: target time suggested from the typical time per input, per child or group average`

---

## Phase 8 – Schnellzuweisung mehrerer Sets (W10)

### 8.1 Aufgabensets-Seite `src/routes/lehrkraft/sets/+page.svelte`

1. Zustand: `let chosen = $state<string[]>([]);`
2. In jeder Tabellenzeile (nur wenn **nicht** `sorting`) eine erste Spalte:
   `<td><input type="checkbox" value={s.id} bind:group={chosen} aria-label="{s.name} auswählen" /></td>`,
   Kopf `<th></th>`. Kein `name`-Attribut (die Tabellen geschlossener Überschriften sind nicht im
   DOM; gesendet wird über versteckte Felder, siehe 3.).
3. In der Kopfzeile neben „Set anlegen“ (nur wenn `!sorting`):
   ```svelte
   <form method="GET" action="/lehrkraft/sets/zuweisen">
   	{#each chosen as id (id)}<input type="hidden" name="set" value={id} />{/each}
   	<button class="btn" disabled={chosen.length === 0}>Sets zuweisen ({chosen.length})</button>
   </form>
   {#if chosen.length > 0}<button type="button" class="btn" onclick={() => (chosen = [])}
   		>Auswahl aufheben</button
   	>{/if}
   ```

### 8.2 Neue Seite `src/routes/lehrkraft/sets/zuweisen/`

`+page.server.ts`:

```ts
export const load: PageServerLoad = async (event) => {
	const teacherId = requireTeacher(event);
	const ids = [...new Set(event.url.searchParams.getAll('set').filter(isUuid))].slice(0, 50);
	const sets = (
		await Promise.all(
			ids.map(async (id) => {
				const s = await getSet(db(), teacherId, id);
				if (!s || s.archived) return null;
				const w = await setWorkload(db(), teacherId, id);
				return { id: s.id, name: s.name, tasks: w.tasks, inputs: w.inputs };
			})
		)
	).filter((s) => s !== null);
	if (sets.length === 0) redirect(303, '/lehrkraft/sets');
	const [students, groups] = await Promise.all([
		listStudents(db(), teacherId),
		listGroups(db(), teacherId)
	]);
	return { sets, students, groups };
};

export const actions: Actions = {
	assign: async (event) => {
		const teacherId = requireTeacher(event);
		const form = await event.request.formData();
		const setIds = strs(form, 'set').filter(isUuid);
		const studentIds = strs(form, 'studentId').filter(isUuid);
		const targetMode = str(form, 'targetMode') === 'same' ? 'same' : 'each';
		return guarded(async () => {
			if (studentIds.length === 0)
				throw new ValidationError('Bitte mindestens ein Kind auswählen.');
			let done = 0;
			const skipped: string[] = [];
			for (const setId of setIds) {
				const set = await getSet(db(), teacherId, setId);
				if (!set) continue;
				const targetTimes = await suggestTargets(db(), teacherId, setId, studentIds, targetMode);
				if (Object.values(targetTimes).some((t) => t <= 0)) {
					skipped.push(set.name); // no tasks
					continue;
				}
				await assign(db(), teacherId, { setId, studentIds, modes: [...RUN_MODES], targetTimes });
				done++;
			}
			return { done, kids: studentIds.length, skipped };
		});
	}
};
```

`+page.svelte`:

1. Zurück-Link „← Aufgabensets“, `<h1>Sets zuweisen</h1>`.
2. Liste der Sets: Name, „{tasks} Aufgaben · {inputs} Eingaben“; für jedes Set ein verstecktes
   Feld `name="set"` im Formular.
3. Hinweis (klein): „Es gelten die Einstellungen der Sets, alle Rennarten werden freigegeben, die
   Zielzeit für ‚Gegen die Zeit‘ wird nach der typischen Zeit pro Eingabe vorgeschlagen. Zum
   Anpassen danach die Zuweisung öffnen.“
4. Kinder-Auswahl **wie auf der Set-Seite** (`GroupPicker` + Abschnitte je Klasse mit
   Checkboxen `name="studentId"`, `bind:group={selectedStudents}`).
5. Nur wenn `selectedStudents.length >= 2`: Fieldset „Zielzeit bei ‚Gegen die Zeit‘“ mit zwei
   Radios `name="targetMode"`: „für jedes Kind einzeln (nach seiner typischen Zeit)“ (`each`,
   vorausgewählt) und „für alle gleich (Durchschnitt der ausgewählten Kinder)“ (`same`).
6. Knopf „Zuweisen“ (deaktiviert ohne Kinder). Formular mit `use:enhance`, nach Erfolg
   `selectedStudents = []`.
7. Erfolgsmeldung: „{form.done} Set(s) an {form.kids} Kind(er) zugewiesen.“ und Link
   „Zu den Zuweisungen“ (`/lehrkraft/zuweisungen`); bei `form.skipped.length`:
   „Übersprungen (keine Aufgaben): …“. Fehler über `form.error`.

**Servertest:** Zwei Sets, zwei Kinder (eins mit Messwerten), `suggestTargets` + `assign` wie in der
Action → 4 Zuweisungen mit allen Rennarten und `targetTime > 0`. (Die Action selbst nicht testen;
die Logik steckt in `suggestTargets` und `assign`.)

**Abnahme:** Auf „Aufgabensets“ zwei Sets anhaken (auch unter verschiedenen Überschriften),
„Sets zuweisen (2)“ → Kinder bzw. eine Gruppe wählen → „Zuweisen“ → beide Sets erscheinen auf
„Zuweisungen“ beim Kind oben; in „Zuweisung bearbeiten“ sind alle Rennarten angehakt und die
Zielzeit eingetragen.

**Commit:** `Sets: assign several sets at once with suggested target times`

---

## Phase 9 – Doku und E2E

1. `README.md`, Abschnitt Funktionen: „Auswertung“ (Zeitraum gespeichert, nach Klassen),
   „Zuweisungen“ (neue Seite), Zielzeit-Vorschlag nach typischer Zeit pro Eingabe (12 Monate,
   +10 %, abgebrochene und ausgeschlossene Rennen zählen nicht), Schnellzuweisung. Die Stelle
   „die Zielzeit ist mit einem Vorschlag vorbelegt“ entsprechend präzisieren.
2. `tests/e2e/flow.e2e.ts`, im Test „teacher sees the evaluation“ ergänzen:
   - `page.goto('/lehrkraft/zuweisungen')`, Button mit Namen `/Testkind/` klicken,
     in der Tabelle den Link mit „1×“ (Rennart „Normal“) klicken → Überschrift enthält den
     Set-Namen und „Testkind“; `a11y(page)`.
   - Auf der Lernstand-Seite: Überschrift „Rennen“ steht vor „Auf einen Blick“
     (z. B. per `boundingBox()`-Vergleich der beiden Überschriften).
3. `npm run test:e2e` (desktop + ipad) grün; axe ohne Befund.
4. Diesen Plan oben auf **„Stand: umgesetzt“** setzen und Abweichungen notieren.

**Commit:** `Docs and e2e for the teacher views, assignments and target times`

---

## Nicht Teil dieses Plans (bewusst weggelassen)

- Gruppen als eigene Zuweisungsart in der Datenbank (Gruppen werden aus den Einzelzuweisungen
  abgeleitet, W6).
- Unterschiedliche typische Zeiten je Aufgabenformat: Blitzblick-Eingaben zählen mit, obwohl ihre
  Zeit erst nach dem Ausblenden des Bildes gemessen wird. Bei Bedarf später nach Format trennen.
- Wiederholungen falsch gelöster Aufgaben (`repeatWrong`) werden bei der Zahl der Eingaben für den
  Vorschlag nicht mitgerechnet; der Puffer von 10 % deckt kleine Abweichungen ab.
- Ein Motorschaden bei „Bestzeit jagen“ zählt (wörtlich nach Rückmeldung) **nicht** für die Zeit.
  Soll er zählen: in `countsForTiming` und `runCountsForTiming` `mode === 'record'` ergänzen.

## Reihenfolge und Commits

1. Phase 1 – `Dienes material: single cubes without gaps, aligned under the rods`
2. Phase 2 + 3 – `Evaluation: median time per input, timing exclusion of runs, saved evaluation period`
3. Phase 4 – `Teacher: evaluation replaces the overview, grouped by class, saved period`
4. Phase 5 – `Child report: races first with the last 7 days, timing exclusion, time per input`
5. Phase 6 – `Teacher: assignments page per child and group with runs per race mode`
6. Phase 7 – `Assignments: target time suggested from the typical time per input, per child or group average`
7. Phase 8 – `Sets: assign several sets at once with suggested target times`
8. Phase 9 – `Docs and e2e for the teacher views, assignments and target times`
