# Antonia – Arbeitsplan „Blitzblick“ (strukturierte Mengen schnell erkennen)

> **Stand: umgesetzt.** Abweichungen vom Plan: Das Fingerbild der 9 folgt der Regel „Daumen
> zuerst“ (Zeile in `FINGER_PATTERNS`). Die Engine liefert das Bild erst in den Phasen „Anzeige“
> und „Wiederholung“ (nie vorher). Alle Phasen in einem Zug umgesetzt.

Dieser Plan ist so geschrieben, dass er **Schritt für Schritt von oben nach unten** abgearbeitet
werden kann. Jeder Schritt nennt Dateien, Änderungen, Tests und ein Abnahmekriterium. Wenn etwas
im Code anders aussieht als hier beschrieben, erst nachlesen und dann so anpassen, dass das
beschriebene Verhalten entsteht. Den bestehenden Code nicht „aufräumen“.

**Voraussetzung:** `PLAN-2026-12.md` ist umgesetzt, mindestens Phase 3 (`failedAt` /
`failedTask` im Rennzustand). Falls Phase 3 noch fehlt, die dort beschriebenen Felder in Phase 4
dieses Plans mit anlegen.

> **Grundregel Datenschutz:** Keine realen Personendaten, Passwörter, Secrets oder Dumps ins
> Repository. Testdaten immer erfunden (z. B. „Klasse 1z“, „Testkind“).

---

## 0. Arbeitsweise (gilt für jede Phase)

1. Node liegt nicht im Standard-PATH. In jeder Shell zuerst: `export PATH=$HOME/.local/bin:$PATH`
2. Nach **jedem** nummerierten Schritt: `npm run check` (0 Fehler), `npm test` (grün),
   `npm run lint` (bei Formatfehlern `npm run format`).
3. Nach jeder **Phase** ein Commit mit englischer Nachricht im bisherigen Stil.
4. **Keine Schemaänderung / Migration nötig:** Aufgabeninhalte sind JSON (`task.content`),
   `answer_event.kind` ist `text`. Neue Felder im Rennzustand (`RunState`, `Current`) sind
   optional, alte gespeicherte Rennen laufen weiter.
5. Stil: Svelte 5 Runes, Tabs, deutsche UI-Texte, englische Code-Kommentare (sparsam), reine
   Logik in `src/lib/domain` mit Unit-Tests daneben (`*.test.ts`).
6. E2E-Tests (`npm run test:e2e`, Projekte `desktop` und `ipad`) am Ende der Phasen 5 und 6.

---

## 1. Anforderungen und Entscheidungen

| Nr. | Anforderung                                                                      | Entscheidung / Umsetzung                                                                                                                                   |
| --- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Neue Kategorie „Blitzblick“ neben Plus, Minus, Mal, Geteilt                      | Eigenes **Aufgabenformat** `blitz` (neben `arithmetic`) und eigene Kachel im Set-Assistenten                                                               |
| B2  | Mengen auswählen, Darstellung je Aufgabe wählbar                                 | Jede Aufgabe = **eine Menge + eine Darstellung**. Dieselbe Menge darf mehrfach im Set stehen (6 als Finger, Würfel, Punktfeld)                             |
| B3  | Darstellungen: Punktfeld, Dienes, Finger (bis 10), Würfel (bis 6)                | Punktfeld und Dienes **1–100**, Finger **1–10**, Würfel **1–6**. In jeder Auswahl nur passende Darstellungen                                               |
| B4  | Anzeigedauer pro Set wählbar                                                     | Neue Einstellung `flashTime` (ms), Ebenen **Set** und **Kind** (Nachteilsausgleich, wie „Zeit pro Aufgabe“)                                                |
| B5  | Nach Ablauf: Antwort ohne Zeitlimit                                              | Bei Blitzblick gilt **keine** Zeit pro Aufgabe (`taskTimeLimit`/`onTimeout` werden ignoriert)                                                              |
| B6  | Start der Anzeige                                                                | Das Kind tippt **„Zeigen“** (Auge-Icon); erst dann erscheint die Menge für `flashTime`                                                                     |
| B7  | „Weiß ich nicht“                                                                 | Eigener **?-Knopf** neben dem Zahlenfeld bzw. bei den Auswahlknöpfen                                                                                       |
| B8  | Nach Fehler oder „?“: Menge erneut zeigen, bis weitergefahren bzw. neu gestartet | **Nur die Menge, keine Zahl.** Normal / Gegen die Zeit: Bild bleibt bis „Weiter“. Fehlerfrei / Bestzeit jagen: Motorschaden, Bild bleibt bis „Neu starten“ |
| B9  | Nicht gelöste Aufgabe später wiederholen (nicht direkt als nächste)              | Ans **Ende der Warteschlange**; **so oft, bis sie richtig ist**. Nur wenn sie die letzte offene Aufgabe ist, kommt sie zwangsläufig sofort                 |
| B10 | Fingerbilder                                                                     | Bis 5 **eine** Hand (links), ab 6 links volle Hand + rechts weitere Finger; **Daumen zuerst**; Ausnahme **4 = vier Finger ohne Daumen**                    |

### 1.1 Fingerbilder (Tabelle als eine Konstante, leicht änderbar)

Gezeigt werden die Hände so, wie das Kind auf die **eigenen Handrücken** schaut: linke Hand links
im Bild, Daumen jeweils zur Bildmitte.

| Zahl | linke Hand                               | rechte Hand                               |
| ---- | ---------------------------------------- | ----------------------------------------- |
| 1    | Daumen                                   | –                                         |
| 2    | Daumen, Zeige                            | –                                         |
| 3    | Daumen, Zeige, Mittel                    | –                                         |
| 4    | Zeige, Mittel, Ring, Klein (kein Daumen) | –                                         |
| 5    | alle                                     | –                                         |
| 6–8  | alle                                     | Daumen (+ Zeige, + Mittel)                |
| 9    | alle                                     | Daumen, Zeige, Mittel, Ring **(⚠ offen)** |
| 10   | alle                                     | alle                                      |

> **⚠ Vor Phase 2 klären:** Soll die 9 analog zur 4 als „rechte Hand ohne Daumen“
> (Zeige bis Klein) dargestellt werden? Der Plan setzt bis zur Klärung die Regel „Daumen zuerst“
> um; die Änderung ist eine Zeile in `FINGER_PATTERNS`.

### 1.2 Ablauf einer Blitzblick-Aufgabe beim Kind

```
bereit ──[Zeigen]──▶ Bild (flashTime) ──▶ Antwort (unbegrenzt, Zahlenfeld/Auswahl + „?“)
                                             │
                     richtig ◀───────────────┤
                     (Auto fährt, nächste)   │ falsch oder „?“
                                             ▼
                       Normal / Gegen die Zeit: Bild bleibt stehen ──[Weiter]──▶ Aufgabe ans Ende
                       Fehlerfrei / Bestzeit:   Motorschaden, Bild bleibt ──[Neu starten]
```

---

## Phase 1 – Format `blitz` und Mengenbilder (Domain)

**Dateien:** `src/lib/domain/formats/types.ts`, neu `src/lib/domain/formats/blitz.ts`
(+ `blitz.test.ts`), `src/lib/domain/formats/index.ts`, neu `src/lib/domain/quantity.ts`
(+ `quantity.test.ts`), `src/lib/domain/numberRange.ts` (+ Test)

### 1.1 Typen (`types.ts`)

```ts
export const QUANTITY_DISPLAYS = ['dots', 'dienes', 'fingers', 'dice'] as const;
export type QuantityDisplay = (typeof QUANTITY_DISPLAYS)[number];

export interface BlitzContent {
	format: 'blitz';
	/** The quantity shown, 1–100. */
	n: number;
	display: QuantityDisplay;
}

export type TaskContent = ArithmeticContent | BlitzContent;
```

`HintVisual` um `| { kind: 'quantity'; n: number; display: QuantityDisplay }` erweitern.
`TaskFormat` um ein optionales Mitglied erweitern (hält die Engine formatneutral):

```ts
/** Formats whose picture is shown only briefly (quick recognition). */
flash?(content: C): Extract<HintVisual, { kind: 'quantity' }>;
```

### 1.2 Mengen-Logik (`quantity.ts`)

1. `QUANTITY_MAX: Record<QuantityDisplay, number> = { dots: 100, dienes: 100, fingers: 10, dice: 6 }`
2. `displaysFor(n): QuantityDisplay[]` – alle Darstellungen mit `1 <= n <= QUANTITY_MAX[d]`.
3. `QUANTITY_LABEL = { dots: 'Punktfeld', dienes: 'Dienes-Material', fingers: 'Fingerbild', dice: 'Würfelbild' }`
4. `FINGER_PATTERNS: Record<number, { left: Finger[]; right: Finger[] }>` mit
   `type Finger = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'` nach Tabelle 1.1.
5. `DICE_PIPS: Record<1..6, [col, row][]>` im 3×3-Raster (Standardwürfel: 2 und 3 diagonal von
   oben rechts nach unten links, 6 zwei Spalten à drei).
6. Punktfeld und Dienes brauchen **keine** neue Logik: `fieldCells(n, '+', 0)` und
   `dienesGroups(n, '+', 0)` aus `visuals.ts` liefern Zehnerstreifen (bis 10), Zwanzigerfeld
   (bis 20) und Hunderterfeld (bis 100) mit Fünfer-/Zehnerstruktur.

**Tests:** `displaysFor(6)` = alle vier, `displaysFor(7)` ohne Würfel, `displaysFor(11)` nur
Punktfeld + Dienes; jede Fingerzahl hat genau n gestreckte Finger; 4 ohne linken Daumen; jede
Würfelzahl hat genau n Augen; `fieldCells(6,'+',0)` hat 6 belegte Punkte.

### 1.3 Format (`blitz.ts`)

- `validate`: zod `{ format: 'blitz', n: int 1–100, display: enum }`, zusätzlich
  `n <= QUANTITY_MAX[display]` (Meldung z. B. „Würfelbilder gibt es nur bis 6.“).
- `present`: `{ question: 'Wie viele?', parts: [{ kind: 'gap', role: 'result' }], speech: 'Wie viele hast du gesehen?' }`
  – **keine Zahl** im Text oder in der Sprachausgabe.
- `steps` = 1, `expected` = `n`, `check` = Eingabe als Zahl `=== n`, `solution` = `String(n)`.
- `flash(c)` = `{ kind: 'quantity', n: c.n, display: c.display }`.
- `hint(c)` = `{ text: '', visual: flash(c) }` (wird in Vitrine/Auswertung als Bild genutzt;
  im Rennen schaltet die Engine Tipps für Blitzblick ab, siehe Phase 4).
- `solved(c)` = `"6 (Fingerbild)"`, `label1(c)` = `"Blitzblick 6 · Fingerbild"`.
- `distractors`: Nachbarn `n±1`, `n±2`, bei Finger/Punktfeld/Dienes zusätzlich `n±5`, ab 10
  `n±10`; nur Werte `>= 1` und `<= QUANTITY_MAX[display]`; gemischt wie in `arithmetic`.
- `errorPattern`: `invalid`, `offByOne` (±1), neu `offByFive` (±5, „Fünferstruktur nicht genutzt?“),
  `offByTen` (±10), `digitSwap` ab 10. Label `offByFive` in `ERROR_PATTERN_LABELS` ergänzen.
- `family(c)` = `"Blitzblick " + QUANTITY_LABEL[c.display]`.
- In `formats/index.ts` registrieren.

**Tests (`blitz.test.ts`):** Validierung (Würfel 7 → Fehler, Finger 10 ok, Punktfeld 100 ok,
0 und 101 → Fehler); `present` enthält die Zahl nicht (auch nicht in `speech`); `check`,
`distractors` (keine Duplikate, nie `n`, Würfel nie > 6), `errorPattern`, `family`.

### 1.4 Einordnung des Sets (`numberRange.ts`)

1. `RangeKey` + `RANGE_ORDER` + `RANGE_LABEL` um `'blitz'` („Blitzblick“) erweitern, in
   `RANGE_ORDER` **an erster Stelle** (Blitzblick wird vor dem Rechnen im ZR 10 geübt).
2. `classifySet`: nur Blitzblick-Aufgaben → `'blitz'`; Blitzblick gemischt mit Rechenaufgaben →
   `'mixed'`. Danach wie bisher, aber nur `arithmetic`-Inhalte betrachten
   (`c.format === 'arithmetic' && c.expr`).
3. Alle Stellen, an denen `npm run check` wegen der Union `TaskContent` meckert (`.expr` auf
   `TaskContent`), durch `c.format === 'arithmetic'` absichern – nicht umbauen.

**Abnahme Phase 1:** Unit-Tests grün; ein Blitzblick-Inhalt lässt sich über
`createTasks` (Service `tasks.ts`, validiert über das Format-Register) speichern.

Commit: `Blitz format: quick recognition of structured quantities (dots, dienes, fingers, dice)`

---

## Phase 2 – Bilder: Finger, Würfel, Mengenbild

**Dateien:** neu `src/lib/components/visual/FingerVisual.svelte`,
neu `src/lib/components/visual/DiceVisual.svelte`,
neu `src/lib/components/visual/QuantityVisual.svelte`,
`src/lib/components/visual/DienesVisual.svelte`, `src/lib/components/race/HintVisual.svelte`

1. **`FingerVisual`** (`n`): SVG mit einer bzw. zwei Händen (Handrücken, Daumen zur Mitte),
   gestreckte Finger nach `FINGER_PATTERNS`, gebeugte Finger als kurze Stummel. Schlichte
   Flächen im Stil der vorhandenen Icons (Hautton neutral, dunkle Kontur). Explizite
   `width`/`height` setzen (Safari, siehe Kommentar in `DotField`). `aria-label="Fingerbild"` –
   **ohne Zahl**.
2. **`DiceVisual`** (`n`): weißes Quadrat mit abgerundeten Ecken, schwarze Augen nach
   `DICE_PIPS`. `aria-label="Würfelbild"`.
3. **`DienesVisual`**: optionale Prop `groupFive` – nach dem 5. Einerwürfel eine Lücke wie im
   Punktfeld (bessere Struktur beim schnellen Erkennen). Standard `false` (Tipps unverändert).
4. **`QuantityVisual`** (`n`, `display`, `display settings`, `size: 'big' | 'small'`):
   - `dots` → `<DotField a={n} b={0} op="+" />`
   - `dienes` → `<DienesVisual a={n} b={0} op="+" groupFive />`
   - `fingers` → `FingerVisual`, `dice` → `DiceVisual`
   - `big` füllt im Rennen den Aufgabenbereich (ca. `min(22rem, 90%)` breit, `max-height: 40dvh`),
     `small` ist ein Vorschaubild für die Tabellen der Lehrkraft (ca. 4 rem hoch).
5. **`HintVisual`**: Zweig `visual.kind === 'quantity'` → `QuantityVisual` (damit Vitrine und
   Auswertung die Mengen ohne Zusatzarbeit zeigen).
6. Aria-Label von `DotField` prüfen: enthält keine Anzahl (heute „Zehnerfeld“ usw.) – so lassen.

**Prüfung:** Kurzer Vitest-Browser-Test oder manuelle Prüfung auf `/lehrkraft/technik`
(dort ggf. eine Vorschau aller Finger- und Würfelbilder 1–10 bzw. 1–6 einbauen, hilft beim
Abgleich mit Tabelle 1.1).

**Abnahme:** Alle Mengen 1–10 sehen in allen passenden Darstellungen richtig aus (Lehrkraft
gegenprüfen lassen, besonders 4 und 9).

Commit: `Blitz pictures: finger patterns, dice, quantity picture for dots and dienes`

---

## Phase 3 – Einstellung „Anzeigedauer“

**Dateien:** `src/lib/domain/settings.ts` (+ Test), `src/lib/components/SettingsEditor.svelte`
(nur falls nötig), `src/routes/lehrkraft/sets/[id]/+page.svelte`,
`src/routes/lehrkraft/sets/[id]/+page.server.ts`, `src/lib/components/SetWizard.svelte`

1. `settingsSchema.flashTime: z.number().int().min(200).max(10000)`, Default **2000**.
2. `SETTING_META.flashTime`:
   - Label „Anzeigedauer bei Blitzblick“, Gruppe `'Zeit'`, `levels: ['set', 'student']`
   - Optionen: 0,5 s · 1 s · 1,5 s · 2 s · 3 s · 4 s · 5 s · 7 s · 10 s
     (Werte in ms, Anzeige „1,5 Sekunden“; `formatNumber` für abweichende Werte).
3. `flashTime` ist eine **Rennen-Einstellung** (nicht in `TASK_LEVEL_KEYS`); die Engine liest
   `state.settings.flashTime ?? DEFAULT_SETTINGS.flashTime` (alte Rennen).
4. Set-Einstellungen: Für **reine Blitzblick-Sets** im `SettingsEditor` ausblenden
   (`exclude`): `hintAfter`, `solutionAfter`, `repeatWrong`, `taskTimeLimit`, `onTimeout`,
   `visualMaterial`. Für **reine Rechen-Sets** `flashTime` ausblenden. Gemischte Sets zeigen alles.
   Die Seite `sets/[id]` bekommt dafür `range` (aus `classifySet`) im `load`.
5. Beim Kind (`kinder/[id]`) bleibt `flashTime` immer sichtbar (Nachteilsausgleich).
6. Im Assistenten (Phase 5) wird `flashTime` bei Blitzblick **oben im Schritt 1** gewählt und
   als Set-Einstellung gespeichert; im `SettingsEditor` des Assistenten dann ausgeblendet.

**Tests (`settings.test.ts`):** `flashTime` aus Set wird vom Kind überschrieben, von der
Zuweisung nicht; `layerFromForm` liest `s.flashTime`; `formatSettingValue('flashTime', 1500)`
= „1,5 Sekunden“.

Commit: `Settings: display time for quick recognition (set and child)`

---

## Phase 4 – Engine: Zeigen, Antworten, „?“, Weiter

**Dateien:** `src/lib/domain/run/engine.ts`, `src/lib/domain/run/engine.test.ts`

Die Engine erkennt Blitzblick über `formatOf(def.content).flash` (kein `if format === 'blitz'`).

### 4.1 Zustand

`Current` um optionale Felder erweitern:

```ts
/** Quick recognition: when the child tapped "Zeigen" (server time). */
flashedAt?: number;
/** Quick recognition: after a mistake or "?" the picture stays until the child goes on. */
revealed?: boolean;
```

### 4.2 Neue Funktionen

1. **`show(state, { key }, now)`**: nur bei Flash-Aufgaben, nur wenn `!cur.flashedAt` →
   `cur.flashedAt = now`. Kein Ereignis. Feedback `{ outcome: 'shown' }`
   (`Feedback['outcome']` erweitern). Sonst `ignored`.
2. **`answer()`** für Flash-Aufgaben:
   - `ignored`, wenn `!cur.flashedAt`, `cur.revealed` oder
     `now - cur.flashedAt < flashTime - 300` (Antwort während das Bild noch zu sehen ist).
   - **richtig:** wie bisher (`done += 1`, `firstTry` nur bei `presentation === 1 && wrong === 0`),
     aber **kein** zusätzliches `needsRepeat` (die Wiederholung ist schon passiert).
   - **falsch:** Ereignis wie bisher. Fehlerfrei-Modi → `finish(…, 'failed')` mit
     `state.failedAt` (siehe PLAN-2026-12 Phase 3, **auch bei `record`** für Flash-Aufgaben).
     Sonst `cur.wrong += 1; cur.revealed = true` – **kein** `registerWrong` (keine Tipps, keine
     Lösung), keine deaktivierten Auswahlknöpfe.
3. **`unknown(state, { key }, now)`** („?“): gleiche Bedingungen und Wirkung wie eine falsche
   Antwort, Ereignis `kind: 'unknown'`, `given: null`, `correct: false`, `errorPattern: null`.
   `AnswerEventDraft['kind']` um `'unknown'` erweitern.
4. **`proceed(state, { key }, now)`** („Weiter“): nur wenn `cur.revealed`. Aufgabe ans Ende der
   Warteschlange (`state.queue.push(cur.taskId)`, `requeues` zählen, `total` **nicht** erhöhen –
   die Aufgabe ist ja noch offen), dann `advance()`. Kein Ereignis.
   Wiederholung **unbegrenzt**, bis die Aufgabe richtig ist (B9).
5. **`timeout()`**: für Flash-Aufgaben immer `ignored` (B5). `CurrentView.taskTimeLimit` = 0.
6. **`currentKey`**: `revealed`/`flashedAt` gehören **nicht** in den Schlüssel (der Schlüssel
   ändert sich erst mit der nächsten Präsentation), damit „Weiter“ und doppelte Taps sauber
   über `key` laufen.

### 4.3 Ansicht

`CurrentView` um optionales Feld erweitern:

```ts
flash?: {
	visual: Extract<HintVisual, { kind: 'quantity' }>;
	/** 'ready': wait for "Zeigen"; 'flash': picture visible; 'answer': picture gone; 'revealed': picture stays. */
	phase: 'ready' | 'flash' | 'answer' | 'revealed';
	flashMs: number;
	/** Remaining display time (phase 'flash'), for a reload in the middle of it. */
	remainingMs: number;
};
```

Nach einem Neuladen während `answer` wird das Bild **nicht** erneut gezeigt (kein Schummeln
durch Neuladen). `hint`/`solution` sind bei Flash-Aufgaben immer `null`.

`FailedTaskView` (PLAN-2026-12 Phase 3) bei Flash-Aufgaben: `visual` = Mengenbild,
`solution: null` und neues Feld `flash: true` (Oberfläche zeigt das Bild direkt, ohne Zahl,
ohne „Merk dir das!“-Knopf).

### 4.4 Tests (`engine.test.ts`)

- Antwort vor „Zeigen“ und während der Anzeige → `ignored`; danach angenommen.
- Richtig beim ersten Mal → `firstTry`, Auto fährt.
- Falsch im Normalmodus → `revealed`, keine Tipps; `proceed` → Aufgabe am Ende der Queue,
  nächste Aufgabe ist eine andere; `total` unverändert.
- Dreimal falsch, dann richtig → Rennen endet trotzdem, `done === uniqueTasks`.
- Letzte offene Aufgabe falsch → `proceed` zeigt sie sofort wieder (einzige Möglichkeit).
- „?“ → Ereignis `kind: 'unknown'`, gleiches Verhalten wie falsch.
- Fehlerfrei und Bestzeit jagen: falsch oder „?“ → `failed`, `failedTask.flash === true`,
  `solution === null`.
- `timeout` bei Flash-Aufgabe → `ignored`; Kind-Einstellung `taskTimeLimit` wirkt nicht.
- Gemischtes Set (Rechen- und Blitzblick-Aufgabe): Rechenaufgabe verhält sich wie bisher.
- Altes gespeichertes Rennen ohne `flashTime` → Default 2000.

Commit: `Run engine: quick recognition with show, unknown and go on, repeated until solved`

---

## Phase 5 – API und Rennoberfläche

**Dateien:** `src/routes/api/run/[runId]/+server.ts`, `src/lib/server/services/runs.ts`,
`src/lib/server/services/analytics.ts`, `src/lib/server/services/trophies.ts`,
`src/lib/components/race/RaceGame.svelte`, `src/lib/components/Icon.svelte`,
`src/lib/server/db/schema.ts` (nur Typ)

### 5.1 Server

1. API-Aktionen ergänzen: `{ type: 'show', key }`, `{ type: 'unknown', key }`,
   `{ type: 'proceed', key }` (jeweils mit `actionId`), in `RunAction` und `act()` an die
   Engine-Funktionen durchreichen.
2. `schema.ts`: Typ von `answerEvent.kind` um `'unknown'` erweitern (nur `$type`, keine Migration).
3. `awardTrophy`: Fehlerzählung `kind IN ('answer','unknown') AND correct = false`.
4. Auswertung (`analytics.ts`, Lauf-Detailseite): `unknown` als „Weiß ich nicht (?)“ anzeigen,
   bei „sofort richtig“ wie eine falsche Antwort behandeln.
5. Vitrine (`trophies.ts`): bei `unknown` „?“ in `wrong` aufnehmen; Bild kommt über `hint()`.
6. `ClientSettings` um `flashTime` erweitern (für die Anzeige der Restzeit nach dem Neuladen
   reicht `view.current.flash`, das Feld hilft beim Vorlesen/Hinweis „1,5 Sekunden“).

### 5.2 Oberfläche (`RaceGame.svelte`)

Neuer Zweig im Aufgabenbereich, wenn `cur.flash` vorhanden:

1. **`ready`**: großer `IconButton` `icon="eye"` (neues Icon „Auge“ in `Icon.svelte`),
   Label „Zeigen“, `primary large`. Text darüber: „Schau genau hin!“. Zahlenfeld/Auswahl
   ausgeblendet (nicht nur deaktiviert, damit nichts ablenkt). Taste Leertaste/Enter = Zeigen.
   Tipp → `send({ type: 'show', key })`; **erst nach der Antwort des Servers** wird das Bild
   gezeigt und die Anzeigezeit gemessen (robust bei Verbindungsproblemen; die übliche
   „Keine Verbindung“-Meldung greift).
2. **`flash`**: `QuantityVisual size="big"` für `remainingMs` (Client-Timer per
   `setTimeout`/`loop`), danach automatisch Phase `answer`. Im reizarmen Modus ohne
   Ein-/Ausblendanimation, sonst kurzes Einblenden (≤ 100 ms, zählt nicht zur Anzeigezeit).
   Fortschrittsbalken (Tank) für die Anzeigezeit **nicht** zeigen (lenkt ab).
3. **`answer`**: Frage „Wie viele?“ + Lücke wie bei Rechenaufgaben, Zahlenfeld bzw. Auswahl.
   Zusätzlich **„?“-Knopf**:
   - Zahlenfeld: eigene breite Taste unter dem Zahlenfeld („?“, `aria-label="Weiß ich nicht"`),
     Tastatur: `?`.
   - Auswahl: zusätzlicher Knopf „?“ hinter den Zahlen.
   - Tipp → `send({ type: 'unknown', key })`.
   - Vorlesen bei `readAloud === 'auto'`: „Wie viele hast du gesehen?“ (Zahl nie vorlesen).
4. **`revealed`** (Normal / Gegen die Zeit): Meldung „Schau noch einmal genau hin.“ (kein
   „Die Lösung ist …“), `QuantityVisual size="big"` dauerhaft, darunter `IconButton icon="play"`
   „Weiter“ → `send({ type: 'proceed', key })`. Zahlenfeld ausgeblendet.
   Vorlesen: „Schau noch einmal genau hin.“
5. **Motorschaden** (Fehlerfrei / Bestzeit jagen) mit `view.failedTask?.flash`: unter
   `FAILED_TEXT` direkt das Mengenbild (ohne Zahl, ohne „Merk dir das!“-Knopf) bis „Neu starten“.
6. `feedbackMessage`: Ausgang `shown` ohne Meldung/Ton; falsche Antwort bei Flash-Aufgaben →
   Text aus Punkt 4 statt „Noch nicht – probier es nochmal.“; „Deine Antwort war: …“ bleibt.
7. Zeitmessung `ms` der Antwort ab **Ende der Anzeige** (nicht ab Erscheinen der Aufgabe).
8. Layout prüfen: iPad hoch/quer, Handy quer (`max-height: 500px`) – Bild + „Weiter“ müssen ohne
   Scrollen sichtbar sein.

### 5.3 E2E (`tests/e2e/flow.e2e.ts`)

Set mit Blitzblick-Aufgaben (z. B. 3 Finger, 6 Würfel) anlegen (über Service/Seed wie die
übrigen Tests), Kind fährt Normal: Zeigen → Bild sichtbar → verschwindet → richtige Antwort;
falsche Antwort → Bild bleibt, „Weiter“ → später kommt die Aufgabe wieder; „?“ funktioniert.
Fehlerfrei: „?“ → Motorschaden mit Bild. axe ohne Befund (desktop + ipad).

**Abnahme:** Ablauf wie in 1.2; nach Neuladen in der Antwortphase erscheint kein Bild.

Commit: `Race: quick recognition with show button, unknown button and picture after mistakes`

---

## Phase 6 – Set-Assistent „Blitzblick“

**Dateien:** neu `src/lib/domain/blitzWizard.ts` (+ Test), `src/lib/domain/wizard.ts`,
`src/lib/components/SetWizard.svelte`, neu `src/lib/components/BlitzDraftRow.svelte`,
`src/lib/server/wizardForm.ts`, `src/lib/server/taskForm.ts`,
`src/routes/lehrkraft/sets/neu/+page.server.ts`, `src/routes/lehrkraft/sets/[id]/aufgaben/*`

### 6.1 Domain (`blitzWizard.ts`)

```ts
export const blitzParams = z.object({
	/** 6, 10, 20, 100 – preselects "from/to" and the possible displays. */
	range: z.coerce.number().default(10),
	from: z.coerce.number().int().min(1).max(100).default(1),
	to: z.coerce.number().int().min(1).max(100).default(10),
	/** Optional "only these numbers", e.g. "4, 6, 9" (overrides from/to). */
	fixed: z.string().max(200).default(''),
	displays: z.array(z.enum(QUANTITY_DISPLAYS)).min(1, 'Bitte mindestens eine Darstellung wählen.'),
	flashTime: z.coerce.number().int().min(200).max(10000).default(2000)
});
```

`generateBlitz(input)`:

1. Mengenliste aus `fixed` (falls gesetzt) bzw. `from..to`.
2. Für jede Menge **jede gewählte Darstellung, die passt** (`displaysFor(n)`) → eine Aufgabe.
   Reihenfolge: nach Menge, innerhalb der Menge in der Reihenfolge Finger, Würfel, Punktfeld,
   Dienes (das Set wird beim Kind ohnehin gemischt, siehe Vorauswahl „Zufall“).
3. Warnungen: Darstellung passt zu keiner gewählten Menge („Würfelbilder gibt es nur bis 6 – sie
   werden bei 7 bis 10 weggelassen.“), mehr als 100 Aufgaben → auf 100 kürzen + Hinweis,
   keine Aufgaben → Fehler.
4. `tags`: `Blitzblick`, `ZR <range>`, je Darstellung (`Finger`, `Würfel`, `Punktfeld`, `Dienes`).
5. `suggestBlitzName`: „Blitzblick bis 10 (Finger, Würfel)“ bzw. „Blitzblick 4, 6, 9“.
6. `origin = { kind: 'generator', generator: 'blitz', params }`.

`WizardPreview.drafts` wird zu `TaskContent[]`.

**Tests:** 1–10 mit Finger+Würfel+Punktfeld → 6 kommt dreimal vor (Finger, Würfel, Punktfeld),
7 zweimal (kein Würfel); nur Würfel, 1–10 → 6 Aufgaben + Warnung; `fixed` überschreibt
`from/to`; Name und Schlagworte.

### 6.2 Oberfläche (`SetWizard.svelte`)

1. Neue Kachel **„Blitzblick“** (Symbol: kleines Auge oder Blitz, `aria-hidden`) in `OPS`.
   Ist sie gewählt, wird statt der Rechen-Fragen ein eigener Block gezeigt (die übrigen
   Fieldsets nur bei Rechenarten):
   - **Zahlenraum** (Kacheln 6 / 10 / 20 / 100) → setzt „von 1 bis …“.
   - **Mengen**: „von“ / „bis“ und optional „nur diese Zahlen (z. B. 4, 6, 9)“.
   - **Darstellung** (Kontrollkästchen): Punktfeld, Dienes-Material, Fingerbild _(bis 10)_,
     Würfelbild _(bis 6)_. Passt eine Darstellung zu **keiner** gewählten Menge, ist sie
     deaktiviert mit Hinweis; passt sie nur zu einem Teil, Hinweis „nur bei 1 bis 6“.
   - **Anzeigedauer** (Dropdown wie in Phase 3).
   - „Wie oft alle Aufgaben?“ wie bisher; „Anzahl der Aufgaben“ entfällt (ergibt sich aus der
     Auswahl, Anzeige „Das sind 26 Aufgaben.“, live berechnet mit `generateBlitz`).
   - Kleine Vorschau-Leiste mit je einem Beispielbild der gewählten Darstellungen.
2. Formularfelder `b.*` statt `p.*`; Action `?/preview` erkennt am Feld `kind=blitz`, welcher
   Generator läuft (`previewFromForm` → `generateBlitz` bzw. `generateFromWizard`).
3. **Vorschau-Tabelle** für Blitzblick mit `BlitzDraftRow`:
   `Nehmen | Menge | Darstellung | Bild | (Entfernen)`
   - Menge: Zahlenfeld 1–100.
   - Darstellung: `<select>` mit **nur den passenden** Darstellungen (`displaysFor(menge)`).
     Wird die Menge so geändert, dass die gewählte Darstellung nicht mehr passt, springt sie auf
     die erste passende und es erscheint kurz „Würfelbild geht nur bis 6 – jetzt Punktfeld.“
   - Bild: `QuantityVisual size="small"` (sofortige Kontrolle).
   - Felder `d.<i>.format=blitz`, `d.<i>.n`, `d.<i>.display`.
4. **Selbst festlegen** (manuell) bei Blitzblick: leere Zeilen mit `BlitzDraftRow`; „+ Aufgabe“,
   „+ 5 Aufgaben“ wie bisher; zusätzlich pro Zeile Knopf „Menge kopieren“ (gleiche Menge,
   nächste noch nicht verwendete Darstellung), damit 6 als Finger/Würfel/Punktfeld schnell
   entsteht.
5. Beim Speichern eines neuen Sets: `flashTime` aus dem Assistenten als Set-Einstellung
   (`settings.flashTime`), der `SettingsEditor` blendet die in Phase 3.4 genannten Einstellungen
   aus.
6. „Aufgaben zu bestehendem Set hinzufügen“ (`sets/[id]/aufgaben`): Ist das Set ein reines
   Blitzblick-Set, ist die Kachel Blitzblick vorausgewählt. Mischen bleibt möglich.

### 6.3 Server

1. `taskForm.ts`: `blitzFromForm(form, prefix)` und `taskFromForm(form, prefix)`, das nach
   `format` verzweigt (Standard `arithmetic`, alte Formulare bleiben gültig).
2. `wizardForm.ts`: `createDraftTasks` nutzt `taskFromForm`; leere Blitzblick-Zeilen (keine
   Menge) werden ignoriert.
3. `previewFromForm`: siehe 6.2 Punkt 2; `nestParams` mit Array-Feld `displays`.
4. Einzelne Aufgabe bearbeiten (`sets/[id]/aufgabe/[taskId]`): für Blitzblick-Aufgaben eine
   kleine Feldgruppe (Menge + Darstellung + Vorschaubild) statt `TaskFields`; Server nutzt
   `taskFromForm`.

**E2E:** Lehrkraft legt „Blitzblick bis 10“ mit Finger + Würfel + Punktfeld an, ändert in der
Vorschau bei einer Zeile die Darstellung, speichert; Set erscheint unter der Überschrift
„Blitzblick“; die Set-Einstellungen zeigen „Anzeigedauer“, aber keine Tipp-Einstellungen.

**Abnahme:** Die Menge 6 lässt sich als drei verschiedene Aufgaben (Finger, Würfel, Punktfeld)
in ein Set aufnehmen; in keiner Auswahl erscheint eine unpassende Darstellung.

Commit: `Set wizard: quick recognition sets with a display per task`

---

## Phase 7 – Feinschliff und Doku

1. Set-Übersicht und Set-Detailseite: Aufgabenliste zeigt bei Blitzblick ein kleines Bild statt
   nur `label1` (optional, wenn die Liste sonst schwer lesbar ist).
2. Auswertung je Kind: Gruppierung nach `family` („Blitzblick Fingerbild“ usw.) ist automatisch
   da; prüfen, dass die Fehlermuster-Tabelle `offByFive` lesbar anzeigt.
3. `README.md` / Hilfe für Lehrkräfte: Abschnitt „Blitzblick“ (Darstellungen, Anzeigedauer,
   Ablauf beim Kind, Verhalten in den Rennarten).
4. Abschluss: `npm run check`, `npm test`, `npm run lint`, `npm run test:e2e`.

Commit: `Blitz: overview pictures, docs`

---

## Offene Punkte / Risiken

| Punkt                               | Stand / Vorschlag                                                                                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fingerbild der 9                    | **Klären** (siehe 1.1); bis dahin „Daumen zuerst“                                                                                                                     |
| Punktfeld bis 10 als Zehnerstreifen | Nutzt das bestehende Punktfeld (1 × 10 mit Fünferlücke). Falls ein 2 × 5-Zehnerfeld gewünscht ist: eigene Variante                                                    |
| Dienes über 100                     | Nicht vorgesehen (keine Hunderterplatten); Mengen bis 100                                                                                                             |
| Wiederholung „bis richtig“          | Kann bei einem Kind, das eine Menge nie erkennt, lange dauern. Bewusst so gewünscht; in der Auswertung sichtbar                                                       |
| Letzte offene Aufgabe falsch        | Kommt zwangsläufig direkt wieder (keine andere Aufgabe mehr übrig)                                                                                                    |
| „Gegen die Zeit“                    | Die Uhr läuft auch während „Zeigen“/„Weiter“ – passt zur Rennart; Zielzeit ggf. großzügiger wählen (Hinweis in Doku)                                                  |
| Schummeln                           | Antwort während der Anzeige wird abgelehnt, Neuladen zeigt das Bild nicht erneut. Die Anzahl steht technisch in den Daten der Seite – für die Altersgruppe unkritisch |

## Reihenfolge und Commits

1. Phase 1 – `Blitz format: quick recognition of structured quantities (dots, dienes, fingers, dice)`
2. Phase 2 – `Blitz pictures: finger patterns, dice, quantity picture for dots and dienes`
3. Phase 3 – `Settings: display time for quick recognition (set and child)`
4. Phase 4 – `Run engine: quick recognition with show, unknown and go on, repeated until solved`
5. Phase 5 – `Race: quick recognition with show button, unknown button and picture after mistakes`
6. Phase 6 – `Set wizard: quick recognition sets with a display per task`
7. Phase 7 – `Blitz: overview pictures, docs`
