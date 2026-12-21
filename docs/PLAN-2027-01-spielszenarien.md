# Antonia – Arbeitsplan „Spielszenarien“ (Raketenstart und Labyrinth)

> **Stand: umgesetzt** (Stand: 21.12.2026). Die E2E-Tests und die manuellen Prüfungen im Browser
> aus den Abnahmen stehen noch aus, siehe Abweichungen. Grundlage: Konzept der Projektleitung
> (PDF), Bewertung `docs/Bewertung-Spielszenarien.docx` und die Antworten der Projektleitung darauf.
>
> **Abweichungen bei der Umsetzung:**
>
> - **Migration (2.2):** zwei Dateien statt einer: `drizzle/0008_familiar_lady_ursula.sql` (neue
>   Spalten) und `drizzle/0009_student_maze.sql` (Tabelle `student_maze` und das `UPDATE` für die
>   bestehenden Pokale). Inhalt wie geplant.
> - **Commit-Nachrichten:** Die Commits bis einschließlich Phase 4 tragen teils abweichende
>   Nachrichten („Phase 2: …“, „Phase 3.1: …“, „Phase 3.4: …“, „Phase 4: …“).
> - **Schritt 2.3:** `setId` und `meta` in `trophies.ts` wurden erst mit dem Abschluss von Phase 3
>   ergänzt. In `src/routes/ueben/vitrine/[id]/+page.svelte` behält die Bezeichnung eines Preises
>   die Form mit `TROPHY_LABEL` (gleiche Texte wie `awardLabel`).
> - **Anhang A:** Die Testdateien `scenarios.test.ts`, `aliens.test.ts` und `maze.test.ts`
>   (A.2, A.4, A.6) fehlten zunächst, und `engine.maze.test.ts` (A.7) enthielt einen anderen Test.
>   Alle vier sind jetzt wörtlich nach dem Plan ergänzt (22 Tests grün). In
>   `ScenarioPicker.svelte` (A.15) wich ein Wort im Hilfetext ab (jetzt wie im Plan).
> - **Schritt 3.1 (h):** Die Sternwertung über alle Spiele hinweg fehlte bei „Kind wählt das Spiel“
>   (Hilfsfunktion `mergeStars`); sie ist jetzt nachgeholt.
> - **Schritt 3.1 (e):** `updateAssignment` filtert die Bearbeitungsarten einer Labyrinth-Zuweisung
>   auch dann, wenn keine neuen Arten übergeben werden (dann werden die gespeicherten gefiltert).
>   Das Ergebnis ist dasselbe wie im Plan.
> - **Phase 5 / Phase 9, Abzweigung im Labyrinth:** Nach einer richtigen Antwort, an deren Ende der Avatar
>   direkt vor einer Abzweigung steht, zeigte der Plan nur die Abzweigungsknöpfe. Die Meldung „Richtig!“
>   (und im Fehlerfall die Fehlermeldung) stand nur im Aufgabenbereich, der dort nicht sichtbar ist.
>   Der E2E-Test in 9.1 erwartet nach jeder richtigen Antwort diese Meldung oder das Ziel und konnte
>   so mit einem Set aus zwei Aufgaben nie bestehen. Die Rückmeldung wird deshalb zusätzlich im
>   Abzweigungs-Panel angezeigt.
> - **Fehlerbehebung in bestehendem Code (`GameRun.svelte`):** Das Lob („Toll gemacht!") blendet
>   sich nach 1,4 Sekunden selbst aus. Der dafür gestartete Timer wurde nicht gestoppt, wenn eine
>   andere Meldung folgte, und löschte dann auch diese. Beim Blitzblick stand danach die Meldung
>   „Schau noch einmal genau hin." nach dem „?" kurz auf dem Bildschirm oder gar nicht. Der Timer
>   wird jetzt verworfen, sobald eine andere Meldung erscheint. Der Fehler bestand schon vor
>   dieser Arbeit; er wurde durch den fehlgeschlagenen E2E-Test `quantity.e2e.ts` in der CI
>   sichtbar.
> - **Schritt 9.1 (E2E-Test):** Der Test klickte an einer Abzweigung und prüfte sofort wieder, ob der
>   Knopf sichtbar ist, ohne das Ergebnis der Wahl abzuwarten. Kam die Antwort des Servers noch
>   nicht, klickte er ein zweites Mal und wartete dann vergeblich auf einen Knopf, der wegen einer
>   Zwischenaufgabe nicht mehr erschien. Der Test wartet jetzt nach jedem Klick, bis die nächste
>   Abzweigung bereit ist oder eine Aufgabe erscheint.
> - **Schritt 3.6 (Testcode):** drei reine Typkorrekturen ohne Verhaltensänderung, sonst meldet
>   `svelte-check` Fehler: `scenario: 'rocket' as const`; `let p: RunPayload & { feedback?: Feedback }`
>   und `p.feedback!` (zwei Stellen).
> - **Zwischenstand von Schritt 3.4:** Pokale, die mit dem ersten, abweichenden Stand von Schritt 3.4
>   entstanden (Commits `1b72177` bis `1d0d690`), haben keinen Set-Namen (`set_name` ist leer).
>   Zwei alte Tests waren dort verändert und sind wieder im ursprünglichen Zustand. Der Fehler
>   wurde mit dem Commit „Games: assignments per game, …“ behoben.
> - **Noch nicht ausgeführt:** `npm run test:e2e` (in der Umgebung der Umsetzung gibt es kein
>   PostgreSQL und kein Redis) und die manuellen Prüfungen im Browser aus den Abnahmen der
>   Phasen 4 bis 8. Die Schlussprüfung unten ist deshalb noch nicht abgehakt.

Dieser Plan ist so geschrieben, dass er **Schritt für Schritt von oben nach unten** abgearbeitet
werden kann, auch von einem kleineren Modell. Jeder Schritt nennt Dateien, Änderungen, Tests und
ein Abnahmekriterium.

**Regeln für die Umsetzung (bitte genau einhalten):**

1. Phasen und Schritte **in der angegebenen Reihenfolge** abarbeiten. Keinen Schritt überspringen.
2. Code aus **Anhang A** wird **wörtlich** übernommen. Er ist vorab geprüft (Unit-Tests,
   `svelte-check`, ESLint, Prettier, Sichtprüfung im Browser). Nicht „verbessern“, nicht umbenennen.
3. Code in den Schritten, der mit **„Neu:“** oder **„Ersetzen durch:“** markiert ist, ebenfalls
   wörtlich übernehmen. **„Vorher:“** zeigt, wie die Stelle heute aussieht. Sieht sie anders aus:
   erst die Datei lesen, dann so anpassen, dass das beschriebene Verhalten entsteht. Nicht raten.
4. Kurze Code-Stücke im Text sind manchmal ohne die Einrückung der Umgebung abgedruckt. Beim
   Einfügen an die Einrückung der Stelle anpassen; `npm run format` richtet den Rest.
5. Bestehenden Code nicht „aufräumen“, keine Dateien löschen oder umbenennen, außer der Plan sagt
   es ausdrücklich.
6. Die Texte für Kinder stehen **nur** in `src/lib/domain/scenarios.ts`. In Komponenten keine
   neuen Kindertexte erfinden, außer der Plan nennt sie.
7. Wenn ein Test rot bleibt und die Ursache nach zweimaligem Nachsehen unklar ist: **anhalten** und
   den Fehler mit Datei und Meldung berichten, statt Tests abzuschwächen.

> **Grundregel Datenschutz:** Keine realen Personendaten, Passwörter, Secrets oder Dumps ins
> Repository. Testdaten immer erfunden (z. B. „Raketenkind“, „Testkind“).

---

## 0. Arbeitsweise (gilt für jede Phase)

1. Node liegt nicht im Standard-PATH. In jeder Shell zuerst: `export PATH=$HOME/.local/bin:$PATH`
2. Nach **jedem** nummerierten Schritt: `npm run check` (0 Fehler), `npm test` (grün),
   `npm run lint` (bei Formatfehlern zuerst `npm run format`, dann erneut `npm run lint`).
3. Nach jeder **Phase** ein Commit mit der angegebenen englischen Nachricht.
4. Stil: Svelte 5 Runes, Tabs, deutsche UI-Texte, englische Code-Kommentare (sparsam), reine Logik
   in `src/lib/domain` mit Unit-Tests daneben (`*.test.ts`), Server-Logik in
   `src/lib/server/services`, Integrationstests in `tests/unit/services.test.ts`.
5. Imports im Projekt: innerhalb von `src/lib/domain` relativ **ohne** Endung (`'./random'`),
   sonst mit Alias und Endung (`'#lib/domain/scenarios.ts'`), wie im bestehenden Code.
6. E2E-Tests (`npm run test:e2e`) erst in Phase 9.

---

## 1. Anforderungen und Entscheidungen

| Nr. | Anforderung                                                     | Entscheidung / Umsetzung                                                                                                                                                                                                                                                                                                              |
| --- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | Das Spiel wird beim **Zuweisen** gewählt                        | Neue Spalte `assignment.scenario` (`race`, `rocket`, `maze`, `choice`). `task_set.scenario` bleibt in der Datenbank, wird aber **nicht mehr benutzt**                                                                                                                                                                                 |
| S2  | Mehrere Sets **und** mehrere Spiele in einem Schritt zuweisen   | Spielauswahl mit Häkchen. Für **jedes Kind × jedes angehakte Spiel** entsteht eine eigene Zuweisung                                                                                                                                                                                                                                   |
| S3  | Option „Kind wählt das Spiel selbst“                            | `assignment.scenario = 'choice'`: **eine** Karte, auf der das Kind das Spiel antippt. Jeder Lauf speichert das gespielte Spiel in `run.scenario`                                                                                                                                                                                      |
| S4  | Karte pro Set **und** Spiel, einfaches Symbol vor dem Namen     | Kinder-Startseite bündelt nach Set **und** Spiel. Symbole: Rennen = **blauer Flitzer** (`RaceCar racer blue`), Rakete, Labyrinth, Auswahl (Fragezeichen)                                                                                                                                                                              |
| S5  | Bearbeitungsarten und Kennzeichnung bleiben                     | `normal` bronze, `flawless` silber, `time` gold, `record` Stoppuhr. Rennen unverändert                                                                                                                                                                                                                                                |
| S6  | Rakete: Aufgaben betanken die Rakete, voll → Start              | Tankfüllung = `done / total` (wie die Strecke beim Rennen). Nach dem Start: Planet mit Außerirdischem, Foto                                                                                                                                                                                                                           |
| S7  | Rakete: Fotos mit Rahmen nach Bearbeitungsart                   | Bronze (Normal), Silber (Fehlerfrei), Gold (Gegen die Zeit), **blau mit Stoppuhr** (Bestzeit jagen). ⚠ Der blaue Rahmen ist eine Annahme, Änderung: eine Zeile `awards` in `scenarios.ts`                                                                                                                                             |
| S8  | Rakete „Gegen die Zeit“                                         | **Regenwolke ohne Blitze**, rückt in Zehntel-Schritten vor. Ist sie zuerst da: Lauf endet (`timeUp`), **kein Start, kein Foto**                                                                                                                                                                                                       |
| S9  | Rakete „Bestzeit jagen“                                         | Geisterrakete tankt nach dem Verlauf der Bestzeit und startet, wenn sie voll ist                                                                                                                                                                                                                                                      |
| S10 | Rakete „Fehlerfrei“                                             | Fehler → Leck in der Leitung, Lauf endet (`failed`), wie der Motorschaden                                                                                                                                                                                                                                                             |
| S11 | Sichtungsregel                                                  | 1. erfolgreicher Start: neue Art. Danach **im Schnitt jeder 3. Start** (2–4) eine neue Art, **höchstens eine neue Art pro Aufgabenset**. Ab 10 Arten **im Schnitt jeder 9. Start** (7–11). Sonst eine bekannte Art (möglichst nicht dieselbe wie zuletzt) in einer anderen Pose                                                       |
| S12 | 20 Arten; danach schaltet die Lehrkraft 10 weitere frei         | Im Code sind **30** Arten angelegt. `student.alien_species` (Standard 20). Knopf auf der Kind-Seite der Lehrkraft, nur sichtbar, wenn alle freigeschalteten Arten gesichtet sind                                                                                                                                                      |
| S13 | Vitrine Rakete = Sammelalbum                                    | Raster aller freigeschalteten Arten. Nicht gesichtete nur als **grauer Umriss**. Zähler „x von y Außerirdischen gesichtet“. Klick auf eine Art → Seite mit allen Fotos dieser Art. Fotos stehen nicht direkt in der Vitrine                                                                                                           |
| S14 | Bestzeit pro Spiel getrennt                                     | Bestzeit, Geist und Freischaltung von „Bestzeit jagen“ gelten pro Kind, Set **und** Spiel                                                                                                                                                                                                                                             |
| S15 | Labyrinth ohne Zeit-Bearbeitungsarten                           | Nur `normal` und `flawless`. Beim Zuweisen werden die anderen herausgefiltert                                                                                                                                                                                                                                                         |
| S16 | Mehrere Wege, n bis höchstens n + 3 Hindernisse, kein Verlaufen | **3 Abzweigungen**, jede mit einem kurzen und einem um **ein** Hindernis längeren Ast. Keine Sackgassen. Nach der letzten Abzweigung steht immer mindestens ein Hindernis                                                                                                                                                             |
| S17 | Fehler im Labyrinth                                             | Normal: die Aufgabe kommt später wieder → **zusätzliches Hindernis vor dem Ausgang**. Fehlerfrei: **Mauer**, Lauf endet                                                                                                                                                                                                               |
| S18 | Gleiches Labyrinth bei Wiederholung des Sets                    | Startwert (Seed) und Welt werden **pro Kind und Set** gespeichert (`student_maze`), egal mit welcher Bearbeitungsart und auch nach Änderungen am Set. Die Zahl der Hindernisse passt sich der Aufgabenzahl an. Die Äste haben verschiedene Formen (gerade oder mit Stufe, verschieden tief)                                           |
| S19 | Neues Set → neues Labyrinth, der Weg muss neu gefunden werden   | Neuer Eintrag in `student_maze`, Welt = Anzahl der Labyrinthe des Kindes modulo 5 (Zauberwald, Eiswelt, Wüste, Burg, Meeresgrund). Kommt eine Welt wieder, liegt der kurze Weg an **mindestens 2 der 3 Abzweigungen** auf der anderen Seite als beim letzten Labyrinth des Kindes in dieser Welt (`newMazeSeed`, `MIN_CHANGED_FORKS`) |
| S20 | Avatar statt Auto, Farbe unabhängig vom Auto                    | Sehr einfache Figur in einer **festen Farbe** (Violett, `AVATAR_COLOR` in `maze.ts`), die in allen fünf Welten gut sichtbar ist. Dieselbe Farbe hat der gelaufene Weg auf der Urkunde                                                                                                                                                 |
| S21 | Preis im Labyrinth                                              | **Urkunde** mit Bild des Labyrinths (gelaufener Weg gestrichelt) und Siegel bronze/silber                                                                                                                                                                                                                                             |
| S22 | Nichts ablenkendes während des Rechnens                         | Bewegung nur nach einer richtigen Antwort oder zwischen Aufgaben. Im Labyrinth erscheint die Aufgabe erst, wenn der Avatar am Hindernis steht. Reizarmer Modus: keine Bewegung, keine Sterne, kein Blitz                                                                                                                              |
| S23 | Spiel einer Zuweisung nachträglich ändern?                      | **Nein.** Für ein anderes Spiel wird eine neue Zuweisung angelegt                                                                                                                                                                                                                                                                     |
| S24 | Bestehende Daten                                                | Alle bisherigen Zuweisungen, Läufe und Pokale sind Rennen (Standardwert `race`). Laufende Rennen in Redis laufen weiter (gleicher Schlüssel für Rennen)                                                                                                                                                                               |
| S25 | Adresse der Spielseite                                          | `/ueben/spiel/[assignmentId]?mode=…&spiel=…`. Die alte Adresse `/ueben/rennen/[assignmentId]` leitet weiter                                                                                                                                                                                                                           |
| S26 | Lehrkraft-Ansicht                                               | Auswertung bleibt **pro Set** gebündelt. Neu: Spalte bzw. Symbol „Spiel“ bei Zuweisungen und Läufen. Wörter wie „Rennen“ und „Rennarten“ in der Lehrkraft-Ansicht bleiben **vorerst** stehen (Entscheidung der Projektleitung); nur der Kasten zur Auswahl der Bearbeitungsarten heißt neu „Bearbeitungsarten“                        |

### 1.1 Ablauf im Labyrinth (Kind)

```
Start ──▶ Hindernis = Aufgabe ──[richtig]──▶ Avatar läuft zum nächsten Hindernis ──▶ …
                    │                                    │
                    │ falsch (Normal): Tipp/Lösung        └─ an einer Abzweigung: „Welchen Weg nimmst du?“
                    │   wie bisher, Aufgabe kommt               [Oberer Weg] / [Unterer Weg]
                    │   später als Hindernis vor dem            längerer Ast = 1 Zusatzaufgabe
                    │   Ausgang wieder
                    │ falsch (Fehlerfrei): Mauer, Lauf endet
                    ▼
               Ausgang ──▶ Urkunde
```

Hindernisse sind **nicht** an bestimmte Aufgaben gebunden: Jedes Hindernis zeigt die nächste
Aufgabe der Warteschlange. Deshalb funktionieren „später wiederholen“, „Zeit pro Aufgabe“,
Zerlegungsaufgaben und Blitzblick ohne Sonderlogik. Avatar-Position = Anzahl gelöster Aufgaben
(`view.done`).

### 1.2 Begriffe im Code

| Begriff          | Bedeutung                                                                      |
| ---------------- | ------------------------------------------------------------------------------ |
| `GameScenario`   | ein spielbares Spiel: `'race' \| 'rocket' \| 'maze'`                           |
| `AssignScenario` | was zugewiesen werden kann: `GameScenario` oder `'choice'`                     |
| `AwardKind`      | Preis: `'bronze' \| 'silver' \| 'gold' \| 'record'` (`record` = Stoppuhr)      |
| `AwardMeta`      | Zusatzdaten eines Preises (Außerirdischer auf dem Foto, Labyrinth der Urkunde) |
| `gameKey(id, s)` | Schlüssel `"<id>                                                               | <spiel>"` für Maps pro Zuweisung bzw. Set **und** Spiel |

---

## 2. Überblick der Änderungen

**Neue Dateien**

| Datei                                                  | Inhalt                                             | Quelle     |
| ------------------------------------------------------ | -------------------------------------------------- | ---------- |
| `src/lib/domain/scenarios.ts` (ersetzt die alte Datei) | Spiele, Texte, Preise, Hilfsfunktionen             | Anhang A.1 |
| `src/lib/domain/scenarios.test.ts`                     | Tests                                              | Anhang A.2 |
| `src/lib/domain/aliens.ts` / `aliens.test.ts`          | 30 Arten, Posen, Sichtungsregel                    | A.3 / A.4  |
| `src/lib/domain/maze.ts` / `maze.test.ts`              | Labyrinth-Aufbau, Weg, Gänge                       | A.5 / A.6  |
| `src/lib/domain/run/engine.maze.test.ts`               | Tests der Engine-Erweiterung                       | A.7        |
| `src/lib/components/game/ScenarioIcon.svelte`          | Spielsymbol                                        | A.8        |
| `src/lib/components/game/AwardBadge.svelte`            | Preis-Symbol (Pokal, Fotorahmen, Siegel, Stoppuhr) | A.9        |
| `src/lib/components/rocket/Alien.svelte`               | Außerirdischer (SVG, Posen, Umriss)                | A.10       |
| `src/lib/components/rocket/AlienPhoto.svelte`          | Foto mit Rahmen                                    | A.11       |
| `src/lib/components/rocket/RocketStage.svelte`         | Spielfläche Rakete                                 | A.12       |
| `src/lib/components/maze/MazeStage.svelte`             | Spielfläche Labyrinth (auch Bild auf der Urkunde)  | A.13       |
| `src/lib/components/maze/MazeCertificate.svelte`       | Urkunde                                            | A.14       |
| `src/lib/components/ScenarioPicker.svelte`             | Spielauswahl für Lehrkräfte                        | A.15       |
| `src/lib/server/services/aliens.ts`                    | Sichtung, Album, Freischalten                      | Phase 3.3  |
| `src/lib/server/services/maze.ts`                      | Labyrinth pro Kind und Set                         | Phase 3.2  |
| `src/routes/ueben/spiel/[assignmentId]/…`              | Spielseite (verschoben aus `rennen`)               | Phase 4    |
| `src/routes/ueben/vitrine/alien/[species]/…`           | Fotos einer Art                                    | Phase 8    |
| `tests/e2e/scenarios.e2e.ts`                           | E2E Rakete und Labyrinth                           | Phase 9    |

**Geänderte Dateien (Auswahl):** `engine.ts`, `modes.ts`, `Icon.svelte`, `schema.ts`, neue
Migration, `sets.ts`, `runs.ts`, `trophies.ts`, `analytics.ts`, beide Run-API-Routen,
`runApi.ts`, `RaceGame.svelte` → `game/GameRun.svelte`, `RaceStart.svelte` →
`game/GameStart.svelte`, `ModePicker.svelte`, Kinder-Startseite, Vitrine, Lehrkraft-Seiten zum
Zuweisen, Kind-Seite, Auswertung, `flow.e2e.ts`, `README.md`, `docs/PLAN.md`.

---

## Phase 1 – Domain und Grafik-Bausteine (keine sichtbare Änderung)

**Ziel:** Alle reinen Bausteine liegen im Projekt und sind getestet. Noch nichts davon wird
benutzt (außer `scenarioLabel`/`scenarioOrder` in der Vitrine, die gleich bleiben).

### 1.1 Engine erweitern (`src/lib/domain/run/engine.ts`)

1. In `interface RunState` **nach** dem Feld `failedAt?: …;` einfügen:

   ```ts
   	/** Labyrinth: tasks added because the child took a longer way. */
   	bonus?: number;
   ```

2. In `interface RunView` **nach** `uniqueTasks: number;` einfügen:

   ```ts
   /** Labyrinth: tasks added for longer ways (0 elsewhere). */
   bonus: number;
   ```

3. In `interface Feedback` die Zeile mit `outcome` ersetzen durch:

   ```ts
   outcome: 'correct' | 'wrong' | 'timeout' | 'ignored' | 'shown' | 'chosen';
   ```

   (`chosen` = im Labyrinth wurde ein Weg gewählt.)

4. **Vor** `export function abort(` einfügen (Neu):

   ```ts
   /**
    * Labyrinth: the child took a longer way. `count` tasks of the run are presented once more at the
    * end. They count like repetitions: never "first try", so the stars do not change.
    */
   export function addBonus(state: RunState, count: number, now: number): RunState {
   	if (state.status !== 'running' || count <= 0) return state;
   	const keys = Object.keys(state.tasks);
   	const picked = shuffle(keys, random(state)).slice(0, count);
   	while (picked.length < count) picked.push(keys[picked.length % keys.length]);
   	state.queue.push(...picked);
   	state.total += count;
   	state.bonus = (state.bonus ?? 0) + count;
   	mark(state, now);
   	return state;
   }

   /** Labyrinth: the task is only shown now (after the child chose a way), its time starts anew. */
   export function restartTaskClock(state: RunState, now: number): RunState {
   	if (state.status === 'running' && state.current) state.current.shownAt = now;
   	return state;
   }
   ```

5. In `function view(…)` im zurückgegebenen Objekt **nach** `uniqueTasks: state.uniqueTasks,`
   einfügen:

   ```ts
   		bonus: state.bonus ?? 0,
   ```

6. Datei `src/lib/domain/run/engine.maze.test.ts` aus **Anhang A.7** anlegen.

**Abnahme:** `npm test` grün (die neuen 4 Tests laufen mit).

### 1.2 Neue Domain-Dateien

1. `src/lib/domain/scenarios.ts` **komplett ersetzen** durch Anhang A.1. Die alten Funktionen
   `scenarioLabel` und `scenarioOrder` sind darin enthalten (die Vitrine nutzt sie weiter).
2. `src/lib/domain/scenarios.test.ts` aus A.2 anlegen.
3. `src/lib/domain/aliens.ts` (A.3) und `aliens.test.ts` (A.4) anlegen.
4. `src/lib/domain/maze.ts` (A.5) und `maze.test.ts` (A.6) anlegen.

**Abnahme:** `npm test` grün, `npm run check` ohne Fehler.

### 1.3 Text für Lehrkräfte in `src/lib/domain/modes.ts`

Am Ende der Datei anfügen (Neu):

```ts
/** Help for the teacher when choosing the modes (the same for every game). */
export const MODE_TEACHER_HELP: Record<RunMode, string> = {
	normal: 'Alle Aufgaben lösen, Fehler sind erlaubt.',
	flawless: 'Ohne einen Fehler bis zum Ende. Nach einem Fehler beginnt das Kind neu.',
	record: 'Fehlerfrei und schneller als die eigene Bestzeit aus „Fehlerfrei“.',
	time: 'Vor Ablauf der Zielzeit fertig werden (Zeitmonstertruck bzw. Regenwolke). Fehler sind erlaubt.'
};
```

### 1.4 Icons `up` und `down` (`src/lib/components/Icon.svelte`)

1. Im Typ `IconName` die letzte Zeile `| 'brain';` ersetzen durch:

   ```ts
   		| 'brain'
   		| 'up'
   		| 'down';
   ```

2. **Vor** der Zeile `{:else if name === 'play'}` einfügen:

   ```svelte
   	{:else if name === 'up' || name === 'down'}
   		<path
   			d={name === 'up' ? 'M12 19V5M5 12l7-7 7 7' : 'M12 5v14M5 12l7 7 7-7'}
   			fill="none"
   			stroke="currentColor"
   			stroke-width="2.4"
   			stroke-linecap="round"
   			stroke-linejoin="round"
   		/>
   ```

### 1.5 Grafik-Komponenten anlegen

Ordner `src/lib/components/game/`, `src/lib/components/rocket/`, `src/lib/components/maze/`
anlegen und die Dateien aus Anhang A.8 bis A.15 wörtlich übernehmen:

- `game/ScenarioIcon.svelte` (A.8), `game/AwardBadge.svelte` (A.9)
- `rocket/Alien.svelte` (A.10), `rocket/AlienPhoto.svelte` (A.11), `rocket/RocketStage.svelte` (A.12)
- `maze/MazeStage.svelte` (A.13), `maze/MazeCertificate.svelte` (A.14)
- `ScenarioPicker.svelte` (A.15) direkt in `src/lib/components/`

Hinweise zu den Komponenten (zum Verständnis, nicht ändern):

- `RocketStage` zeigt den Tank auf der Rakete. Der Füllstand kommt fertig animiert vom Aufrufer
  (Tween wie beim Rennen). Die Wolke springt in Zehnteln. Nach `status === 'finished'`: Start
  (1,8 s), dann Raum mit Planet und Außerirdischem, nach 3 s ein Kamerablitz. Reizarm: sofort
  die ruhige Raumszene.
- `MazeStage` bewegt den Avatar mit `requestAnimationFrame` entlang des Wegs (0,35–1,6 s) und ruft
  danach `onarrive()` auf. Die Farbe des Avatars ist fest (`AVATAR_COLOR`), der Aufrufer gibt keine
  Farbe mit. Reizarm, beim ersten Anzeigen und im Bildmodus (`picture`) springt er
  sofort. Die Kamera folgt dem Avatar; an einer offenen Abzweigung zeigt sie beide Äste ganz.
- Bewegte Teile in SVG nutzen **CSS-`transform` per `style:`**, nicht das `transform`-Attribut.
  Nur so animiert Safari zuverlässig.

**Abnahme Phase 1:** `npm run check` 0 Fehler, `npm test` grün, `npm run lint` grün.
**Commit:** `Games: domain for rocket and labyrinth, aliens, run engine extras and drawings`

---

## Phase 2 – Datenbank

### 2.1 Schema (`src/lib/server/db/schema.ts`)

1. Imports oben ergänzen:

   ```ts
   import type {
   	AssignScenario,
   	AwardKind,
   	AwardMeta,
   	GameScenario
   } from '#lib/domain/scenarios.ts';
   ```

2. Tabelle `student`: **nach** `car: …,` einfügen:

   ```ts
   		/** Alien species the child can find in the rocket game (the teacher unlocks more). */
   		alienSpecies: integer('alien_species').notNull().default(20),
   ```

3. Tabelle `taskSet`: über der Zeile `scenario: text('scenario')…` den Kommentar einfügen:

   ```ts
   /** @deprecated The game is chosen per assignment (`assignment.scenario`); unused. */
   ```

4. Tabelle `assignment`: **nach** `setId: …,` (vor `studentId`) einfügen:

   ```ts
   		/** Game of this assignment; 'choice' = the child chooses the game itself. */
   		scenario: text('scenario').$type<AssignScenario>().notNull().default('race'),
   ```

5. Tabelle `run`: **nach** `mode: …,` einfügen:

   ```ts
   		/** The game that was played (for 'choice' assignments the child's choice). */
   		scenario: text('scenario').$type<GameScenario>().notNull().default('race'),
   ```

6. Tabelle `trophy`:
   - `kind: text('kind').$type<TrophyKind>().notNull(),` ersetzen durch
     `kind: text('kind').$type<AwardKind>().notNull(),`
   - Kommentar über `scenario` ändern in `/** Game of the run (for the display case). */`
   - **nach** `scenario: …,` einfügen:

     ```ts
     		/** The set of the run; null when the set was deleted. */
     		setId: uuid('set_id').references(() => taskSet.id, { onDelete: 'set null' }),
     		/** Alien on a photo or labyrinth on a certificate. */
     		meta: jsonb('meta').$type<AwardMeta>().notNull().default({}),
     ```

   - Im Import oben `type TrophyKind` aus `#lib/domain/modes.ts` entfernen, falls es danach nicht
     mehr benutzt wird (ESLint meldet das).

7. Neue Tabelle **nach** `trophy` (Neu):

   ```ts
   /** The labyrinth of a child with a set: the same one every time the set is practised. */
   export const studentMaze = pgTable(
   	'student_maze',
   	{
   		studentId: uuid('student_id')
   			.notNull()
   			.references(() => student.id, { onDelete: 'cascade' }),
   		setId: uuid('set_id')
   			.notNull()
   			.references(() => taskSet.id, { onDelete: 'cascade' }),
   		seed: integer('seed').notNull(),
   		world: integer('world').notNull(),
   		createdAt: createdAt()
   	},
   	(t) => [uniqueIndex('student_maze_uq').on(t.studentId, t.setId)]
   );
   ```

8. `src/lib/server/db/types.ts` muss nicht geändert werden: es sammelt alle Tabellen mit
   `import * as schema` ein, `schema.studentMaze` steht damit automatisch zur Verfügung.

### 2.2 Migration

1. `npm run db:generate -- --name game_scenarios` ausführen. Es entsteht
   `drizzle/0008_game_scenarios.sql` und ein neuer Snapshot in `drizzle/meta/`.
2. Die SQL-Datei prüfen. Sie muss enthalten: `CREATE TABLE "student_maze"`,
   `ADD COLUMN "scenario"` für `assignment` und `run`, `ADD COLUMN "set_id"` und `"meta"` für
   `trophy`, `ADD COLUMN "alien_species"` für `student`, Fremdschlüssel und den Unique-Index.
   Sie darf **kein** `DROP` enthalten. Wenn drizzle-kit nach Umbenennungen fragt: immer
   „create column“ bzw. „create table“ wählen.
3. Ans **Ende** der SQL-Datei anfügen (bestehende Pokale bekommen ihr Set):

   ```sql
   --> statement-breakpoint
   UPDATE "trophy" SET "set_id" = "run"."set_id" FROM "run" WHERE "run"."id" = "trophy"."run_id";
   ```

### 2.3 Pokal-Liste erweitern und Vitrine sofort reparieren

Durch `AwardKind` meldet `npm run check` Fehler in der Vitrine. Minimal beheben (Phase 8 baut die
Vitrine danach richtig um):

1. `src/lib/server/services/trophies.ts`:
   - `listTrophies`: im `select` nach `scenario: trophy.scenario,` einfügen:
     `setId: trophy.setId,` und `meta: trophy.meta,`
   - `trophyDetail`: im zurückgegebenen `trophy: { … }` nach `mode: t.mode,` einfügen:
     `scenario: t.scenario,` und `meta: t.meta,`
2. `src/routes/ueben/vitrine/+page.svelte`:
   - Imports ergänzen: `import AwardBadge from '#lib/components/game/AwardBadge.svelte';` und
     `gameOf` in den bestehenden Import aus `#lib/domain/scenarios.ts` aufnehmen.
   - `<div class="cup"><Trophy kind={t.kind} label /></div>` ersetzen durch
     `<div class="cup"><AwardBadge scenario={gameOf(t.scenario)} kind={t.kind} label /></div>`
   - Bei den Zählern `<span class="mini"><Trophy kind={c.kind} /></span>` bleibt (dort ist `c.kind`
     ein `TrophyKind`).
3. `src/routes/ueben/vitrine/[id]/+page.svelte`:
   - Imports ergänzen: `AwardBadge` (wie oben) und
     `import { SCENARIOS, gameOf } from '#lib/domain/scenarios.ts';`
   - Im Script nach `const t = $derived(data.trophy);` einfügen:
     `const label = $derived(SCENARIOS[gameOf(t.scenario)].texts.awardLabel(t.kind));`
   - Beide `{TROPHY_LABEL[t.kind]}` durch `{label}` ersetzen.
   - `<div class="cup"><Trophy kind={t.kind} label /></div>` ersetzen durch
     `<div class="cup"><AwardBadge scenario={gameOf(t.scenario)} kind={t.kind} label /></div>`
   - Unbenutzte Imports (`Trophy`, `TROPHY_LABEL`) entfernen.

**Abnahme Phase 2:** `npm run check` 0 Fehler, `npm test` grün (der Migrationstest wendet die
neue Migration auf PGlite an).
**Commit:** `Games: assignment and run store the game, trophies get set and extra data`

---

## Phase 3 – Server-Logik

### 3.1 `src/lib/server/services/sets.ts`

**Imports** ergänzen:

```ts
import {
	GAME_SCENARIOS,
	cleanScenarios,
	gameOf,
	modesFor,
	type AssignScenario,
	type GameScenario
} from '#lib/domain/scenarios.ts';
```

**a) Hilfsfunktionen** direkt **nach** der Konstante `countsForChild` einfügen (Neu):

```ts
/** Key for maps per assignment (or set) and game. */
export const gameKey = (id: string, scenario: string) => `${id}|${scenario}`;

/** Best stars per mode over several games (for "Kind wählt das Spiel" in the teacher view). */
function mergeStars(list: (Partial<Record<RunMode, number>> | undefined)[]) {
	const out: Partial<Record<RunMode, number>> = {};
	for (const m of list)
		for (const [mode, n] of Object.entries(m ?? {}) as [RunMode, number][])
			out[mode] = Math.max(out[mode] ?? 0, n);
	return out;
}
```

**b) `starsByMode`** – pro Zuweisung **und Spiel**. Die Funktion ersetzen durch:

```ts
/** Best stars per assignment, game and mode (only runs that count for the child). */
async function starsByMode(db: Db, assignmentIds: string[]) {
	const map = new Map<string, Partial<Record<RunMode, number>>>();
	if (assignmentIds.length === 0) return map;
	const rows = await db
		.select({
			assignmentId: schema.run.assignmentId,
			scenario: schema.run.scenario,
			mode: schema.run.mode,
			stars: sql<number | null>`max(${schema.run.stars})`
		})
		.from(schema.run)
		.innerJoin(assignment, eq(assignment.id, schema.run.assignmentId))
		.where(and(inArray(schema.run.assignmentId, assignmentIds), countsForChild))
		.groupBy(schema.run.assignmentId, schema.run.scenario, schema.run.mode);
	for (const r of rows) {
		if (r.stars === null) continue;
		const key = gameKey(r.assignmentId, gameOf(r.scenario));
		const m = map.get(key) ?? {};
		m[r.mode] = r.stars;
		map.set(key, m);
	}
	return map;
}
```

**c) `listSets`:** die Zeile `scenario: taskSet.scenario,` löschen.

**d) `assign`:**

1. Im Typ von `input` **nach** `modes?: RunMode[];` einfügen:

   ```ts
   		/** Games; one assignment per child and game (default: race). */
   		scenarios?: AssignScenario[];
   ```

2. **Nach** dem Block, der `const modes = …` berechnet, einfügen (Neu):

   ```ts
   const scenarios = cleanScenarios(input.scenarios ?? ['race']);
   if (scenarios.length === 0) throw new ValidationError('Bitte mindestens ein Spiel auswählen.');
   const modesOf = new Map<AssignScenario, RunMode[]>();
   for (const sc of scenarios) {
   	const m = sc === 'maze' ? modesFor('maze', modes) : modes;
   	if (m.length === 0)
   		throw new ValidationError('Für das Labyrinth bitte „Normal“ oder „Fehlerfrei“ auswählen.');
   	modesOf.set(sc, m);
   }
   ```

3. Das `db.insert(assignment).values(…)` ersetzen durch:

   ```ts
   await db.insert(assignment).values(
   	ids.flatMap((studentId) =>
   		scenarios.map((scenario) => ({
   			setId: input.setId,
   			studentId,
   			scenario,
   			startsOn,
   			endsOn,
   			modes: modesOf.get(scenario)!,
   			settings: layerFor(studentId)
   		}))
   	)
   );
   ```

**e) `updateAssignment`:** Den Block `const modes = …` ersetzen durch:

```ts
let modes =
	input.modes === undefined
		? undefined
		: requireModes(input.modes, sanitizeLayer(input.settings ?? {}).targetTime ?? 0);
if (modes && a.assignment.scenario === 'maze') {
	modes = modesFor('maze', modes);
	if (modes.length === 0)
		throw new ValidationError('Für das Labyrinth bitte „Normal“ oder „Fehlerfrei“ auswählen.');
}
```

**f) `listAssignmentsForSet` und `listAssignmentsForStudent`:** im `select` jeweils nach
`modes: assignment.modes,` die Zeile `scenario: assignment.scenario,` einfügen.

**g) `bestTimes`** – pro Set **und Spiel**:

1. Kommentar ändern: `… of the child per set and game (key: gameKey(setId, scenario)).`
2. Im `select` nach `setId: schema.run.setId,` einfügen: `scenario: schema.run.scenario,`
3. Die Schleife am Ende ersetzen durch:

   ```ts
   for (const r of rows) {
   	const key = gameKey(r.setId, gameOf(r.scenario));
   	if (best.has(key) || r.durationMs === null) continue;
   	best.set(key, {
   		runId: r.runId,
   		durationMs: r.durationMs,
   		at: (r.finishedAt ?? new Date()).toISOString()
   	});
   }
   ```

**h) `racesForStudent`** (Lehrkraft, Kind-Seite; bleibt nach Set gebündelt):

1. `StudentRaceAssignment` um zwei Felder ergänzen:

   ```ts
   /** Game of the assignment ('choice': the child chooses). */
   scenario: AssignScenario;
   /** Best time of the child with this set in this game (null for 'choice'). */
   best: BestTime | null;
   ```

2. Im `select` nach `modes: assignment.modes,` einfügen: `scenario: assignment.scenario,`
3. `best: best.get(r.setId) ?? null,` (im Gruppenobjekt) ersetzen durch
   `best: best.get(gameKey(r.setId, 'race')) ?? null,`
4. Im `g.assignments.push({ … })`:
   - `starsByMode: stars.get(r.id) ?? {},` ersetzen durch

     ```ts
     			starsByMode:
     				r.scenario === 'choice'
     					? mergeStars(GAME_SCENARIOS.map((g) => stars.get(gameKey(r.id, g))))
     					: (stars.get(gameKey(r.id, r.scenario)) ?? {}),
     			scenario: r.scenario,
     			best: r.scenario === 'choice' ? null : (best.get(gameKey(r.setId, r.scenario)) ?? null),
     ```

**i) `activeAssignmentsForChild`** (Kind):

1. Über der Funktion einen Typ einfügen (Neu):

   ```ts
   /** What a child can do with one game of an assignment. */
   export interface GameState {
   	/** Modes the child may choose in this game. */
   	modes: RunMode[];
   	/** Best stars per mode since the last reset. */
   	stars: Partial<Record<RunMode, number>>;
   	/** Reference for "Bestzeit jagen" in this game (null until a flawless run). */
   	best: BestTime | null;
   }
   ```

2. Im `select` nach `id: assignment.id,` einfügen: `scenario: assignment.scenario,`
3. Die Zeile `const starsFor = …` löschen.
4. Das `return rows.map(…)` am Ende **komplett** ersetzen durch:

   ```ts
   return rows.map(({ setSettings, assignmentSettings, studentSettings, allowedModes, ...a }) => {
   	const targetTime = resolveSettings({
   		set: setSettings,
   		student: studentSettings,
   		assignment: assignmentSettings
   	}).values.targetTime;
   	/** Allowed by the teacher, and the time race needs a target. */
   	const allowed = cleanModes(allowedModes).filter((m) => m !== 'time' || targetTime > 0);
   	const list: GameScenario[] = a.scenario === 'choice' ? [...GAME_SCENARIOS] : [a.scenario];
   	const games: Partial<Record<GameScenario, GameState>> = {};
   	for (const g of list) {
   		games[g] = {
   			modes: modesFor(g, allowed),
   			stars: stars.get(gameKey(a.id, g)) ?? {},
   			best: best.get(gameKey(a.setId, g)) ?? null
   		};
   	}
   	const own = a.scenario === 'choice' ? null : games[a.scenario]!;
   	return {
   		...a,
   		/** Reference for "Bestzeit jagen" of the assigned game (null for 'choice'). */
   		best: own?.best ?? null,
   		/** Best star rating per mode of the assigned game (empty for 'choice'). */
   		starsByMode: own?.stars ?? {},
   		/** Target time in seconds for the race against the clock (0 = not offered). */
   		targetTime,
   		/** Modes of the assigned game; for 'choice' the modes allowed by the teacher. */
   		modes: own?.modes ?? allowed,
   		/** Per game: modes, stars and best time. */
   		games
   	};
   });
   ```

**j) `groupRaces`** – Karten pro Set **und** Spiel. Die Typen `RaceVariant`, `RaceGroup` und die
Funktion `groupRaces` **komplett** ersetzen durch:

```ts
export type RaceVariant = {
	assignmentId: string;
	/** The game this variant is played in. */
	scenario: GameScenario;
	mode: RunMode;
	/** Target time in seconds (only meaningful for the time race). */
	targetTime: number;
	endsOn: string | null;
	stars: number;
	/** Best time of the child with this set in this game; shown instead of stars for "Bestzeit jagen". */
	best: BestTime | null;
};

export type GameVariants = { scenario: GameScenario; variants: RaceVariant[] };

export type RaceGroup = {
	/** One card per set and game: gameKey(setId, scenario). */
	key: string;
	setId: string;
	setName: string;
	description: string | null;
	items: number;
	endsOn: string | null;
	scenario: AssignScenario;
	/** Variants of the card's game (empty for 'choice'). */
	variants: RaceVariant[];
	/** Only for 'choice': the games the child can choose, each with its variants. */
	games: GameVariants[];
};

type ActiveAssignment = Awaited<ReturnType<typeof activeAssignmentsForChild>>[number];

function addVariants(list: RaceVariant[], a: ActiveAssignment, game: GameScenario) {
	const state = a.games[game];
	if (!state) return;
	for (const mode of state.modes) {
		const targetTime = mode === 'time' ? a.targetTime : 0;
		const stars = state.stars[mode] ?? 0;
		const same = list.find((v) => v.mode === mode && v.targetTime === targetTime);
		if (same) {
			same.stars = Math.max(same.stars, stars);
			if (same.endsOn && a.endsOn && a.endsOn > same.endsOn) same.endsOn = a.endsOn;
			if (!a.endsOn) same.endsOn = null;
		} else {
			list.push({
				assignmentId: a.id,
				scenario: game,
				mode,
				targetTime,
				endsOn: a.endsOn,
				stars,
				best: state.best
			});
		}
	}
}

const byMode = (x: RaceVariant, y: RaceVariant) =>
	RUN_MODES.indexOf(x.mode) - RUN_MODES.indexOf(y.mode) || x.targetTime - y.targetTime;

/**
 * Merges all active assignments of the same set and game into one card with its variants
 * (normal, flawless, one time race per target time). Identical variants from several assignments
 * appear once and show the best stars of all of them. A 'choice' card has one list per game.
 */
export function groupRaces(assignments: ActiveAssignment[]) {
	const groups = new Map<string, RaceGroup>();
	for (const a of assignments) {
		const key = gameKey(a.setId, a.scenario);
		let g = groups.get(key);
		if (!g) {
			g = {
				key,
				setId: a.setId,
				setName: a.setName,
				description: a.description,
				items: a.items,
				endsOn: null,
				scenario: a.scenario,
				variants: [],
				games:
					a.scenario === 'choice' ? GAME_SCENARIOS.map((s) => ({ scenario: s, variants: [] })) : []
			};
			groups.set(key, g);
		}
		if (a.scenario === 'choice') for (const gv of g.games) addVariants(gv.variants, a, gv.scenario);
		else addVariants(g.variants, a, a.scenario);
	}
	return [...groups.values()]
		.map((g) => {
			g.games = g.games.filter((gv) => gv.variants.length > 0);
			const all = [g.variants, ...g.games.map((gv) => gv.variants)];
			for (const list of all) list.sort(byMode);
			const flat = all.flat();
			const ends = new Set(flat.map((v) => v.endsOn));
			if (flat.length > 0 && ends.size === 1) {
				g.endsOn = flat[0].endsOn;
				for (const v of flat) v.endsOn = null;
			}
			return g;
		})
		.filter((g) => g.variants.length > 0 || g.games.length > 0);
}
```

**Abnahme 3.1:** `npm run check` zeigt nur noch Fehler in `runs.ts` (folgt in 3.4) oder keine.

### 3.2 Neu: `src/lib/server/services/maze.ts`

```ts
import { and, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import { MAZE_WORLDS, newMazeSeed } from '#lib/domain/maze.ts';
import { randomSeed } from '#lib/domain/random.ts';

const { studentMaze } = schema;

/**
 * The labyrinth of a child with a set. The first time it is created in the next world (the
 * worlds take turns). When a world comes again, the short way lies on the other side at two forks
 * or more than in the child's last labyrinth of that world. Afterwards it stays the same, also
 * when the set is changed.
 */
export async function mazeFor(
	db: Db,
	studentId: string,
	setId: string
): Promise<{ seed: number; world: number }> {
	const find = async () => {
		const [row] = await db
			.select({ seed: studentMaze.seed, world: studentMaze.world })
			.from(studentMaze)
			.where(and(eq(studentMaze.studentId, studentId), eq(studentMaze.setId, setId)));
		return row ?? null;
	};
	const found = await find();
	if (found) return found;
	const [{ n }] = await db
		.select({ n: sql<number>`count(*)::int` })
		.from(studentMaze)
		.where(eq(studentMaze.studentId, studentId));
	const world = n % MAZE_WORLDS.length;
	const [previous] = await db
		.select({ seed: studentMaze.seed })
		.from(studentMaze)
		.where(and(eq(studentMaze.studentId, studentId), eq(studentMaze.world, world)))
		.orderBy(desc(studentMaze.createdAt))
		.limit(1);
	await db
		.insert(studentMaze)
		.values({ studentId, setId, seed: newMazeSeed(previous?.seed ?? null, randomSeed), world })
		.onConflictDoNothing();
	return (await find())!;
}
```

### 3.3 Neu: `src/lib/server/services/aliens.ts`

```ts
import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../db/types';
import { schema } from '../db/types';
import {
	ALIENS,
	ALIEN_POSES,
	BASE_SPECIES,
	UNLOCK_STEP,
	decideSighting,
	type AlienPose,
	type Sighting
} from '#lib/domain/aliens.ts';
import type { AwardMeta } from '#lib/domain/scenarios.ts';
import { rng } from '#lib/domain/random.ts';
import { ValidationError } from './accounts';
import { studentAccess } from './access';
import { audit } from './audit';

const { trophy, student } = schema;

const asPose = (p: unknown): AlienPose =>
	ALIEN_POSES.includes(p as AlienPose) ? (p as AlienPose) : 'wave';

/** All photos of the rocket game of a child, oldest first. */
async function rocketPhotos(db: Db, studentId: string) {
	const rows = await db
		.select({
			id: trophy.id,
			kind: trophy.kind,
			meta: trophy.meta,
			setId: trophy.setId,
			setName: trophy.setName,
			earnedAt: trophy.earnedAt
		})
		.from(trophy)
		.where(and(eq(trophy.studentId, studentId), eq(trophy.scenario, 'rocket')))
		.orderBy(asc(trophy.earnedAt), asc(trophy.id));
	return rows.filter((r) => typeof r.meta.species === 'string');
}

async function available(db: Db, studentId: string): Promise<number> {
	const [s] = await db
		.select({ n: student.alienSpecies })
		.from(student)
		.where(eq(student.id, studentId));
	return Math.min(s?.n ?? BASE_SPECIES, ALIENS.length);
}

/** The alien of a successful launch (see decideSighting for the rule). */
export async function nextSighting(
	db: Db,
	studentId: string,
	setId: string,
	seed: number
): Promise<AwardMeta> {
	const history: Sighting[] = (await rocketPhotos(db, studentId)).map((r) => ({
		species: r.meta.species!,
		pose: asPose(r.meta.pose),
		isNew: r.meta.isNew === true,
		setId: r.setId
	}));
	const d = decideSighting({
		studentId,
		history,
		setId,
		available: await available(db, studentId),
		random: rng(seed ^ 0x5bd1e995)
	});
	return { species: d.species, pose: d.pose, isNew: d.isNew };
}

/** The album: every species the child can find, seen or not, with the number of photos. */
export async function alienAlbum(db: Db, studentId: string) {
	const photos = await rocketPhotos(db, studentId);
	const limit = await available(db, studentId);
	const seenIds = new Set(photos.filter((p) => p.meta.isNew).map((p) => p.meta.species!));
	const species = ALIENS.slice(0, limit).map((a) => ({
		id: a.id,
		name: a.name,
		seen: seenIds.has(a.id),
		photos: photos.filter((p) => p.meta.species === a.id).length
	}));
	return { available: limit, max: ALIENS.length, seen: seenIds.size, species };
}

/** All photos of one species (null: unknown species or not seen yet). */
export async function alienPhotos(db: Db, studentId: string, speciesId: string) {
	const a = ALIENS.find((x) => x.id === speciesId);
	if (!a) return null;
	const photos = (await rocketPhotos(db, studentId)).filter((p) => p.meta.species === a.id);
	if (photos.length === 0) return null;
	return {
		species: { id: a.id, name: a.name },
		photos: photos.reverse().map((p) => ({
			id: p.id,
			kind: p.kind,
			pose: asPose(p.meta.pose),
			isNew: p.meta.isNew === true,
			setName: p.setName,
			earnedAt: p.earnedAt
		}))
	};
}

/** The teacher unlocks 10 more species once the child has found all available ones. */
export async function unlockAliens(db: Db, teacherId: string, studentId: string) {
	if (!(await studentAccess(db, teacherId, studentId)))
		throw new ValidationError('Kind nicht gefunden.');
	const album = await alienAlbum(db, studentId);
	if (album.available >= ALIENS.length)
		throw new ValidationError('Es gibt keine weiteren Außerirdischen.');
	if (album.seen < album.available)
		throw new ValidationError('Das Kind hat noch nicht alle Außerirdischen entdeckt.');
	await db
		.update(student)
		.set({ alienSpecies: Math.min(album.available + UNLOCK_STEP, ALIENS.length) })
		.where(eq(student.id, studentId));
	await audit(db, teacherId, 'student.aliens.unlock', 'student', studentId);
}
```

Prüfen: `audit(db, teacherId, action, targetType, targetId)` hat diese Signatur (siehe
`services/audit.ts`). Falls nicht, an die vorhandene Signatur anpassen.

### 3.4 `src/lib/server/services/runs.ts`

**Imports** ergänzen/ändern:

```ts
import {
	abort,
	addBonus,
	answer,
	createRun,
	pickTaskSettings,
	proceed,
	restartTaskClock,
	result,
	show,
	tick,
	timeout,
	unknown,
	view,
	type AnswerEventDraft,
	type Feedback,
	type RunState,
	type RunView
} from '#lib/domain/run/engine.ts';
import {
	GAME_SCENARIOS,
	SCENARIOS,
	awardFor,
	gameOf,
	type AwardKind,
	type AwardMeta,
	type GameScenario
} from '#lib/domain/scenarios.ts';
import { buildMaze, forkBonus, walk, type Branch } from '#lib/domain/maze.ts';
import { activeAssignmentsForChild, bestTimes, gameKey, type BestTime } from './sets';
import { mazeFor } from './maze';
import { nextSighting } from './aliens';
```

Aus dem Import von `#lib/domain/modes.ts` wird `trophyFor` nicht mehr gebraucht (ESLint meldet es).

**a) `StoredRun`** – **nach** `engine: RunState;` einfügen:

```ts
	/** Game of the run; missing in runs stored before the games existed (= race). */
	scenario?: GameScenario;
	/** Labyrinth: seed and world of the child's labyrinth and the ways chosen so far. */
	maze?: { seed: number; world: number; choices: Branch[] };
```

**b) `RunPayload`** – **nach** `runId: string;` einfügen:

```ts
	scenario: GameScenario;
	/** Labyrinth: the labyrinth and the ways chosen so far (null in other games). */
	maze: { seed: number; world: number; choices: Branch[] } | null;
	/** Prize of the finished run (null: none or not finished yet). */
	award: { kind: AwardKind; meta: AwardMeta } | null;
```

**c) `activeKey`** ersetzen durch (Rennen behalten den alten Schlüssel, damit laufende Rennen
nach dem Update weiterlaufen):

```ts
const activeKey = (assignmentId: string, scenario: GameScenario, mode: RunMode) =>
	scenario === 'race'
		? `activerun:${assignmentId}:${mode}`
		: `activerun:${assignmentId}:${scenario}:${mode}`;
```

**d) `reference`** ersetzen durch:

```ts
async function reference(db: Db, s: StoredRun) {
	const best = await bestTimes(db, s.studentId, [s.setId], s.runId);
	return best.get(gameKey(s.setId, gameOf(s.scenario))) ?? null;
}
```

**e) Neu** (vor `payload`):

```ts
async function awardOf(db: Db, runId: string): Promise<RunPayload['award']> {
	const [t] = await db
		.select({ kind: trophy.kind, meta: trophy.meta })
		.from(trophy)
		.where(eq(trophy.runId, runId));
	return t ? { kind: t.kind, meta: t.meta } : null;
}

/** Labyrinth: the fork the avatar stands at; the child has to choose the way first. */
function mazeWaiting(s: StoredRun): number | null {
	if (!s.maze || s.engine.status !== 'running') return null;
	const layout = buildMaze(s.maze.seed, s.maze.world, s.engine.uniqueTasks);
	const way = walk(layout, s.maze.choices, 0);
	return way.openFork !== null && s.engine.done >= way.stops.length ? way.openFork : null;
}
```

**f) `payload`:** im zurückgegebenen Objekt **nach** `runId: s.runId,` einfügen:

```ts
		scenario: gameOf(s.scenario),
		maze: s.maze ?? null,
		award: s.engine.status === 'finished' ? await awardOf(db, s.runId) : null,
```

**g) `startOrResumeRun`:**

1. Signatur: `opts: { fresh?: boolean } = {}` ersetzen durch
   `opts: { fresh?: boolean; scenario?: GameScenario } = {}`
2. Die drei Prüfungen direkt nach `if (!available) throw …` (Modus erlaubt, Bestzeit vorhanden)
   ersetzen durch:

   ```ts
   let scenario: GameScenario;
   if (available.scenario === 'choice') {
   	if (!opts.scenario) throw new RunError('not_available', 'Bitte wähle zuerst ein Spiel aus.');
   	scenario = opts.scenario;
   } else {
   	if (opts.scenario && opts.scenario !== available.scenario)
   		throw new RunError('not_available', 'Diese Aufgabe ist nicht verfügbar.');
   	scenario = available.scenario;
   }
   const game = available.games[scenario];
   if (!game || !game.modes.includes(mode))
   	throw new RunError(
   		'mode_locked',
   		'Diese Bearbeitungsart ist für dich gerade nicht freigegeben.'
   	);
   if (mode === 'record' && !game.best)
   	throw new RunError('mode_locked', SCENARIOS[scenario].texts.recordLocked);
   ```

3. `await kv.get(activeKey(assignmentId, mode))` → `activeKey(assignmentId, scenario, mode)`;
   ebenso das spätere `kv.set(activeKey(assignmentId, mode), …)`.
4. Im `db.insert(run).values({ … })` nach `mode,` einfügen: `scenario,`
5. Vor `const stored: StoredRun = {` einfügen:

   ```ts
   const maze =
   	scenario === 'maze'
   		? { ...(await mazeFor(db, studentId, row.set.id)), choices: [] as Branch[] }
   		: undefined;
   ```

6. Im Objekt `stored` nach `engine,` einfügen: `scenario,` und `maze,`

**h) `findResumable`:** neuen letzten Parameter `scenario: GameScenario = 'race'` anfügen und
`activeKey(assignmentId, mode)` → `activeKey(assignmentId, scenario, mode)`.

**i) `awardTrophy`** ersetzen durch:

```ts
async function awardTrophy(db: Db, s: StoredRun, durationMs: number | null) {
	const mode = s.engine.mode ?? 'normal';
	const scenario = gameOf(s.scenario);
	const kind = awardFor(scenario, mode);
	if (!kind) return;
	const [wrong] = await db
		.select({ n: sql<number>`count(*)::int` })
		.from(answerEvent)
		.where(
			and(
				eq(answerEvent.runId, s.runId),
				inArray(answerEvent.kind, ['answer', 'unknown']),
				eq(answerEvent.correct, false)
			)
		);
	const [set] = await db
		.select({ name: taskSet.name })
		.from(taskSet)
		.where(eq(taskSet.id, s.setId));
	let meta: AwardMeta = {};
	if (scenario === 'rocket') meta = await nextSighting(db, s.studentId, s.setId, s.engine.seed);
	if (scenario === 'maze' && s.maze)
		meta = {
			seed: s.maze.seed,
			world: s.maze.world,
			n: s.engine.uniqueTasks,
			choices: [...s.maze.choices]
		};
	await db
		.insert(trophy)
		.values({
			studentId: s.studentId,
			runId: s.runId,
			kind,
			mode,
			scenario,
			setId: s.setId,
			meta,
			setName: set?.name ?? '',
			durationMs,
			mistakes: wrong?.n ?? 0,
			targetMs: mode === 'time' ? s.engine.settings.targetTime * 1000 : null,
			earnedAt: new Date(s.engine.finishedAt ?? Date.now())
		})
		.onConflictDoNothing();
}
```

**j) `persistEnd`:** `activeKey(s.assignmentId, s.engine.mode ?? 'normal')` →
`activeKey(s.assignmentId, gameOf(s.scenario), s.engine.mode ?? 'normal')`

**k) `RunAction`:** neue Zeile nach `proceed` einfügen:

```ts
	| { type: 'choose'; fork: number; branch: Branch; actionId?: string }
```

**l) `act`:** Die Kette `if (action.type === 'answer') { … } else { abort(…) }` ersetzen durch:

```ts
const waiting = mazeWaiting(s);
if (action.type === 'choose') {
	if (waiting !== null && waiting === action.fork && s.maze) {
		const layout = buildMaze(s.maze.seed, s.maze.world, s.engine.uniqueTasks);
		s.maze.choices.push(action.branch);
		addBonus(s.engine, forkBonus(layout, waiting, action.branch), now);
		restartTaskClock(s.engine, now);
		feedback = { outcome: 'chosen' };
	}
} else if (waiting !== null && action.type !== 'tick' && action.type !== 'abort') {
	// labyrinth: no task before the child has chosen the way
} else if (action.type === 'answer') {
	({ feedback, events } = answer(s.engine, action, now));
} else if (action.type === 'timeout') {
	({ feedback, events } = timeout(s.engine, action, now));
} else if (action.type === 'show') {
	({ feedback, events } = show(s.engine, action, now));
} else if (action.type === 'unknown') {
	({ feedback, events } = unknown(s.engine, action, now));
} else if (action.type === 'proceed') {
	({ feedback, events } = proceed(s.engine, action, now));
} else if (action.type === 'tick') {
	tick(s.engine, now);
} else {
	abort(s.engine, now);
}
```

**m) `abortActiveRuns`:** die Schleife `for (const mode of RUN_MODES) { … }` in eine äußere
Schleife `for (const scenario of GAME_SCENARIOS) { … }` setzen und darin beide
`activeKey(assignmentId, mode)` durch `activeKey(assignmentId, scenario, mode)` ersetzen.

### 3.5 `src/lib/server/services/analytics.ts`

In `studentReport` im `select` der Läufe nach `mode: run.mode,` einfügen: `scenario: run.scenario,`

### 3.6 Integrationstests (`tests/unit/services.test.ts`)

1. Imports ergänzen:

   ```ts
   import { alienAlbum, unlockAliens } from '#lib/server/services/aliens.ts';
   import { mazeFor } from '#lib/server/services/maze.ts';
   import {
   	MAZE_WORLDS,
   	MIN_CHANGED_FORKS,
   	buildMaze,
   	shortSides,
   	walk,
   	type Branch
   } from '#lib/domain/maze.ts';
   import { ALIENS } from '#lib/domain/aliens.ts';
   import type { AssignScenario, GameScenario } from '#lib/domain/scenarios.ts';
   ```

   (`eq`, `schema`, `RunMode`, `listTrophies`, `resetProgress`, `findResumable` sind schon
   importiert.)

2. Am Ende der Datei einen neuen Block anfügen:

```ts
describe('game scenarios', () => {
	async function fixture(
		input: { scenarios?: AssignScenario[]; modes?: RunMode[]; tasks?: number } = {}
	) {
		const t = await teacher();
		const s = await createStudent(db, t, {
			firstName: 'Mia',
			username: 'mia',
			password: 'sonne12'
		});
		const ids = await createTasks(
			db,
			t,
			generateMultiplicationRow({ row: 5, from: 1, to: input.tasks ?? 2 }).map((d) => ({
				content: d.content,
				tags: d.tags,
				origin: d.origin
			}))
		);
		const setId = await createSet(db, t, { name: '5er-Reihe', taskIds: ids });
		await assign(db, t, { setId, studentIds: [s], scenarios: input.scenarios, modes: input.modes });
		return { t, s, setId };
	}

	const solve = (s: string, p: RunPayload, now: number, wrong = false) => {
		const c = p.view.current!;
		const value = wrong ? '999' : String(eval(exprText(p).replace('·', '*').replace('=', '')));
		return act(db, kv, s, p.runId, { type: 'answer', key: c.key, value, ms: 500 }, now);
	};

	/** The fork the avatar waits at, or null. */
	const fork = (p: RunPayload) => {
		if (!p.maze || p.view.status !== 'running') return null;
		const way = walk(buildMaze(p.maze.seed, p.maze.world, p.view.uniqueTasks), p.maze.choices, 0);
		return way.openFork !== null && p.view.done >= way.stops.length ? way.openFork : null;
	};

	/** Plays a run to the end; in the labyrinth it always takes `branch`. */
	async function play(
		s: string,
		assignmentId: string,
		mode: RunMode,
		scenario: GameScenario,
		T: number,
		branch: Branch = 0
	) {
		let p = await startOrResumeRun(db, kv, s, assignmentId, mode, T, { scenario });
		let n = 0;
		while (p.view.status === 'running') {
			const f = fork(p);
			p =
				f === null
					? await solve(s, p, T + 1000 * ++n)
					: await act(db, kv, s, p.runId, { type: 'choose', fork: f, branch }, T + 1000 * ++n);
		}
		return p;
	}

	it('one assignment per game and one card per set and game', async () => {
		const { s } = await fixture({ scenarios: ['race', 'rocket', 'maze', 'choice'] });
		const active = await activeAssignmentsForChild(db, s);
		expect(active.map((a) => a.scenario).sort()).toEqual(['choice', 'maze', 'race', 'rocket']);
		const cards = groupRaces(active);
		expect(cards).toHaveLength(4);
		const maze = cards.find((c) => c.scenario === 'maze')!;
		expect(maze.variants.map((v) => v.mode)).toEqual(['normal', 'flawless']);
		const race = cards.find((c) => c.scenario === 'race')!;
		expect(race.variants.map((v) => v.mode)).toEqual(['normal', 'flawless', 'record']);
		const choice = cards.find((c) => c.scenario === 'choice')!;
		expect(choice.variants).toEqual([]);
		expect(choice.games.map((g) => g.scenario)).toEqual(['race', 'rocket', 'maze']);
		expect(choice.games[2].variants.map((v) => v.mode)).toEqual(['normal', 'flawless']);
		expect(choice.games[1].variants.every((v) => v.scenario === 'rocket')).toBe(true);
	});

	it('the labyrinth only has "Normal" and "Fehlerfrei"', async () => {
		const { t, s, setId } = await fixture({ scenarios: ['maze'] });
		await expect(
			assign(db, t, {
				setId,
				studentIds: [s],
				scenarios: ['maze'],
				modes: ['time'],
				settings: { targetTime: 60 }
			})
		).rejects.toBeInstanceOf(ValidationError);
		const [a] = await activeAssignmentsForChild(db, s);
		expect(a.modes).toEqual(['normal', 'flawless']);
		await expect(startOrResumeRun(db, kv, s, a.id, 'record', Date.now())).rejects.toBeInstanceOf(
			ValidationError
		);
		await expect(
			updateAssignment(db, t, a.id, { modes: ['time'], settings: { targetTime: 60 } })
		).rejects.toBeInstanceOf(ValidationError);
	});

	it('"Kind wählt das Spiel": the game is chosen when starting and stored with the run', async () => {
		const { s } = await fixture({ scenarios: ['choice'] });
		const [a] = await activeAssignmentsForChild(db, s);
		await expect(startOrResumeRun(db, kv, s, a.id, 'normal', Date.now())).rejects.toBeInstanceOf(
			ValidationError
		);
		const p = await play(s, a.id, 'normal', 'rocket', Date.now());
		expect(p.scenario).toBe('rocket');
		expect(p.view.status).toBe('finished');
		const [row] = await db.select().from(schema.run).where(eq(schema.run.id, p.runId));
		expect(row.scenario).toBe('rocket');
		const [card] = groupRaces(await activeAssignmentsForChild(db, s));
		const stars = (g: GameScenario) =>
			card.games.find((x) => x.scenario === g)!.variants.find((v) => v.mode === 'normal')!.stars;
		expect(stars('rocket')).toBe(3);
		expect(stars('race')).toBe(0);
	});

	it('an assigned game cannot be played as another game', async () => {
		const { s } = await fixture({ scenarios: ['rocket'] });
		const [a] = await activeAssignmentsForChild(db, s);
		await expect(
			startOrResumeRun(db, kv, s, a.id, 'normal', Date.now(), { scenario: 'race' })
		).rejects.toBeInstanceOf(ValidationError);
	});

	it('the best time counts per game', async () => {
		const { s } = await fixture({ scenarios: ['race', 'rocket'] });
		const active = await activeAssignmentsForChild(db, s);
		const race = active.find((a) => a.scenario === 'race')!;
		const rocket = active.find((a) => a.scenario === 'rocket')!;
		const T = Date.now();
		await play(s, race.id, 'flawless', 'race', T);
		const after = await activeAssignmentsForChild(db, s);
		expect(after.find((a) => a.scenario === 'race')!.best).not.toBeNull();
		expect(after.find((a) => a.scenario === 'rocket')!.best).toBeNull();
		await expect(
			startOrResumeRun(db, kv, s, rocket.id, 'record', T + 100_000)
		).rejects.toBeInstanceOf(ValidationError);
	});

	it('rocket: a photo for every launch, at most one new species per set', async () => {
		const { s, setId } = await fixture({ scenarios: ['rocket'] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		const first = await play(s, a.id, 'normal', 'rocket', T);
		expect(first.award).toMatchObject({ kind: 'bronze', meta: { isNew: true } });
		expect(first.award!.meta.species).toMatch(/^a\d\d$/);
		const second = await play(s, a.id, 'flawless', 'rocket', T + 100_000);
		expect(second.award).toMatchObject({ kind: 'silver', meta: { isNew: false } });
		const third = await play(s, a.id, 'record', 'rocket', T + 200_000);
		expect(third.award?.kind).toBe('record');
		const list = await listTrophies(db, s);
		expect(list.map((x) => [x.scenario, x.setId])).toEqual([
			['rocket', setId],
			['rocket', setId],
			['rocket', setId]
		]);
		expect(await alienAlbum(db, s)).toMatchObject({ available: 20, seen: 1, max: 30 });
	});

	it('rocket: when the cloud comes first there is no launch and no photo', async () => {
		const { t, s } = await fixture({ scenarios: ['rocket'] });
		const [a0] = await activeAssignmentsForChild(db, s);
		await updateAssignment(db, t, a0.id, {
			modes: ['normal', 'time'],
			settings: { targetTime: 30 }
		});
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		const p = await startOrResumeRun(db, kv, s, a.id, 'time', T);
		const late = await act(db, kv, s, p.runId, { type: 'tick' }, T + 31_000);
		expect(late.view.status).toBe('timeUp');
		expect(late.award).toBeNull();
		expect(await listTrophies(db, s)).toHaveLength(0);
	});

	it('the teacher unlocks 10 more species only when all are found', async () => {
		const { t, s } = await fixture({ scenarios: ['rocket'] });
		await expect(unlockAliens(db, t, s)).rejects.toBeInstanceOf(ValidationError);
		const T = Date.now();
		await db.insert(schema.trophy).values(
			ALIENS.slice(0, 20).map((x, i) => ({
				studentId: s,
				kind: 'bronze' as const,
				mode: 'normal' as const,
				scenario: 'rocket',
				setName: 'Erfunden',
				meta: { species: x.id, pose: 'wave', isNew: true },
				earnedAt: new Date(T + i)
			}))
		);
		await unlockAliens(db, t, s);
		expect(await alienAlbum(db, s)).toMatchObject({ available: 30, seen: 20 });
		await expect(unlockAliens(db, t, s)).rejects.toBeInstanceOf(ValidationError);
	});

	it('labyrinth: ways, extra tasks, repeats and the same labyrinth for the set', async () => {
		const { t, s } = await fixture({ scenarios: ['maze'], tasks: 3 });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		let p = await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		expect(p.maze).toMatchObject({ world: 0, choices: [] });
		const layout = buildMaze(p.maze!.seed, p.maze!.world, p.view.uniqueTasks);
		const long = (f: number): Branch => (layout.forks[f].short === 0 ? 1 : 0);
		let n = 0;
		while (fork(p) === null) p = await solve(s, p, T + 1000 * ++n);
		expect(fork(p)).toBe(0);
		// no task before the way is chosen
		const ignored = await solve(s, p, T + 1000 * ++n);
		expect(ignored.feedback.outcome).toBe('ignored');
		expect(ignored.view.done).toBe(p.view.done);
		// the longer way: one task more
		p = await act(db, kv, s, p.runId, { type: 'choose', fork: 0, branch: long(0) }, T + 1000 * ++n);
		expect(p.feedback.outcome).toBe('chosen');
		expect(p.view).toMatchObject({ bonus: 1, total: 4 });
		// choosing again at the same fork does nothing
		const again = await act(
			db,
			kv,
			s,
			p.runId,
			{ type: 'choose', fork: 0, branch: 0 },
			T + 1000 * ++n
		);
		expect(again.view.bonus).toBe(1);
		expect(again.maze!.choices).toEqual([long(0)]);
		// a mistake: the task comes again (one obstacle in front of the exit)
		p = await solve(s, again, T + 1000 * ++n, true);
		expect(p.feedback.outcome).toBe('wrong');
		p = await solve(s, p, T + 1000 * ++n);
		expect(p.view.total).toBe(5);
		// from here on always the short way: no more extra tasks
		while (p.view.status === 'running') {
			const f = fork(p);
			p =
				f === null
					? await solve(s, p, T + 1000 * ++n)
					: await act(
							db,
							kv,
							s,
							p.runId,
							{ type: 'choose', fork: f, branch: layout.forks[f].short },
							T + 1000 * ++n
						);
		}
		expect(p.view).toMatchObject({ status: 'finished', done: 5 });
		expect(p.award).toMatchObject({
			kind: 'bronze',
			meta: { seed: layout.seed, world: 0, n: 3 }
		});
		expect(p.award!.meta.choices).toHaveLength(3);

		// the same labyrinth again, also in another mode
		const next = await startOrResumeRun(db, kv, s, a.id, 'flawless', T + 500_000);
		expect(next.maze).toMatchObject({ seed: layout.seed, world: 0, choices: [] });

		// a new set gets a new labyrinth in the next world
		const ids2 = await createTasks(
			db,
			t,
			generateMultiplicationRow({ row: 2, from: 1, to: 2 }).map((d) => ({
				content: d.content,
				tags: d.tags,
				origin: d.origin
			}))
		);
		const set2 = await createSet(db, t, { name: '2er-Reihe', taskIds: ids2 });
		await assign(db, t, { setId: set2, studentIds: [s], scenarios: ['maze'] });
		const b = (await activeAssignmentsForChild(db, s)).find((x) => x.setId === set2)!;
		const other = await startOrResumeRun(db, kv, s, b.id, 'normal', T + 600_000);
		expect(other.maze!.world).toBe(1);
	});

	it('labyrinth: when a world comes again, the short way changes at two forks or more', async () => {
		const { t, s } = await fixture({ scenarios: ['maze'] });
		const sets: string[] = [];
		for (let i = 0; i <= MAZE_WORLDS.length; i++) {
			const ids = await createTasks(
				db,
				t,
				generateMultiplicationRow({ row: 3, from: 1, to: 2 }).map((d) => ({
					content: d.content,
					tags: d.tags,
					origin: d.origin
				}))
			);
			sets.push(await createSet(db, t, { name: `Set ${i}`, taskIds: ids }));
		}
		const mazes: { seed: number; world: number }[] = [];
		for (const setId of sets) mazes.push(await mazeFor(db, s, setId));
		expect(mazes.map((m) => m.world)).toEqual([0, 1, 2, 3, 4, 0]);
		const before = shortSides(mazes[0].seed);
		const changed = shortSides(mazes[5].seed).filter((b, k) => b !== before[k]).length;
		expect(changed).toBeGreaterThanOrEqual(MIN_CHANGED_FORKS);
		// the same set keeps its labyrinth
		expect(await mazeFor(db, s, sets[0])).toEqual(mazes[0]);
	});

	it('labyrinth "Fehlerfrei": a mistake ends the run (wall)', async () => {
		const { s } = await fixture({ scenarios: ['maze'] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		let p = await startOrResumeRun(db, kv, s, a.id, 'flawless', T);
		if (fork(p) !== null)
			p = await act(db, kv, s, p.runId, { type: 'choose', fork: fork(p)!, branch: 0 }, T + 1);
		p = await solve(s, p, T + 2000, true);
		expect(p.view.status).toBe('failed');
		expect(await listTrophies(db, s)).toHaveLength(0);
	});

	it('resetting the progress also ends running rocket and labyrinth runs', async () => {
		const { t, s, setId } = await fixture({ scenarios: ['rocket'] });
		const [a] = await activeAssignmentsForChild(db, s);
		const T = Date.now();
		await startOrResumeRun(db, kv, s, a.id, 'normal', T);
		expect(await findResumable(kv, s, a.id, 'normal', T + 1000, 'rocket')).not.toBeNull();
		await resetProgress(db, kv, t, s, setId, new Date(T + 2000));
		expect(await findResumable(kv, s, a.id, 'normal', T + 3000, 'rocket')).toBeNull();
	});
});
```

Hinweise: `exprText`, `teacher`, `db`, `kv` sind oben in der Datei definiert. Falls `play` mit
`'race'` für eine Rennen-Zuweisung `{ scenario: 'race' }` übergibt, ist das erlaubt (gleiches Spiel).

**Abnahme Phase 3:** `npm run check` 0 Fehler, `npm test` grün (alle alten Tests unverändert grün,
die neuen 12 Tests grün). Wenn ein **alter** Test rot wird: Phase 3 noch einmal mit dem Plan
vergleichen, nicht den alten Test ändern. Einzige erlaubte Ausnahme: Erwartungen, die mit
`toEqual` ein komplettes Objekt von `groupRaces` vergleichen, dürfen um die neuen Felder
(`key`, `scenario`, `games`) ergänzt werden.
**Commit:** `Games: assignments per game, best times per game, rocket sightings and labyrinth ways`

---

## Phase 4 – API und Adresse der Spielseite

### 4.1 `src/routes/api/run/start/+server.ts`

1. Import: `import { GAME_SCENARIOS } from '#lib/domain/scenarios.ts';`
2. Im `z.object` nach `fresh: …` einfügen: `scenario: z.enum(GAME_SCENARIOS).optional()`
3. `const { assignmentId, mode, fresh } = parsed.data;` →
   `const { assignmentId, mode, fresh, scenario } = parsed.data;` und im Aufruf
   `{ fresh }` → `{ fresh, scenario }`.

### 4.2 `src/routes/api/run/[runId]/+server.ts`

In `z.discriminatedUnion` nach der `proceed`-Zeile einfügen:

```ts
	z.object({
		type: z.literal('choose'),
		fork: z.number().int().min(0).max(10),
		branch: z.union([z.literal(0), z.literal(1)]),
		actionId
	}),
```

### 4.3 `src/lib/client/runApi.ts`

`startRun` ersetzen durch:

```ts
export function startRun(assignmentId: string, mode: string, fresh: boolean, scenario?: string) {
	return post<RunPayload>('/api/run/start', { assignmentId, mode, fresh, scenario }, 2);
}
```

### 4.4 Route verschieben

1. `git mv src/routes/ueben/rennen src/routes/ueben/spiel`
2. Neu: `src/routes/ueben/rennen/[assignmentId]/+server.ts` (alte Lesezeichen):

   ```ts
   import { redirect } from '@sveltejs/kit';
   import type { RequestHandler } from './$types';

   /** Old address of the race page; the game page now lives under /ueben/spiel. */
   export const GET: RequestHandler = ({ params, url }) => {
   	redirect(307, `/ueben/spiel/${params.assignmentId}${url.search}`);
   };
   ```

3. `src/routes/ueben/spiel/[assignmentId]/+page.server.ts` – den Teil ab
   `const requested = event.url.searchParams.get('mode');` bis zum Ende ersetzen durch:

   ```ts
   	const scenario =
   		a.scenario === 'choice' ? parseGameScenario(event.url.searchParams.get('spiel')) : a.scenario;
   	if (!scenario) redirect(303, '/ueben');
   	const game = a.games[scenario];
   	if (!game) error(404, 'Dieses Spiel ist gerade nicht verfügbar.');
   	const requested = event.url.searchParams.get('mode');
   	const mode = requested ? parseRunMode(requested) : (game.modes[0] ?? 'normal');
   	if (!game.modes.includes(mode))
   		error(409, 'Diese Bearbeitungsart ist für dich gerade nicht freigegeben.');
   	if (mode === 'record' && !game.best) error(409, SCENARIOS[scenario].texts.recordLocked);
   	if (a.items === 0) error(409, 'Dieses Set enthält noch keine Aufgaben.');

   	const s = resolveSettings({ student: me.settings }).values;
   	return {
   		assignmentId: id,
   		scenario,
   		mode,
   		setName: a.setName,
   		items: a.items,
   		targetTime: a.targetTime,
   		best: game.best ? { durationMs: game.best.durationMs, at: game.best.at } : null,
   		resumable: await findResumable(kv(), studentId, id, mode, Date.now(), scenario),
   		kidSettings: { calm: s.calm, sound: s.sound, readAloud: s.readAloud }
   	};
   };
   ```

   Imports: `redirect` zu `@sveltejs/kit` hinzufügen,
   `import { SCENARIOS, parseGameScenario } from '#lib/domain/scenarios.ts';`
   Fehlertext oben `'Dieses Rennen ist gerade nicht verfügbar.'` →
   `'Diese Übung ist gerade nicht verfügbar.'`

4. In `src/routes/ueben/spiel/[assignmentId]/+page.svelte`:
   `startRun(data.assignmentId, data.mode, fresh)` →
   `startRun(data.assignmentId, data.mode, fresh, data.scenario)`
5. In `src/routes/ueben/+page.svelte` den Link `href="/ueben/rennen/{v.assignmentId}?mode={v.mode}"`
   vorläufig auf `href="/ueben/spiel/{v.assignmentId}?mode={v.mode}&spiel={v.scenario}"`
   ändern (Phase 6 baut die Seite um).
6. `tests/e2e/flow.e2e.ts`: `await expect(page).toHaveURL(/\/ueben\/rennen\//);` →
   `await expect(page).toHaveURL(/\/ueben\/spiel\//);`

**Abnahme Phase 4:** check/test/lint grün. Manuell (`MIGRATE_ON_DEV=1 npm run dev`): ein Rennen
lässt sich wie bisher fahren, die Adresse lautet `/ueben/spiel/…`; die alte Adresse leitet weiter.
**Commit:** `Games: start a run in a chosen game, choose the way in the labyrinth, game page address`

---

## Phase 5 – Spielansicht für alle Spiele

### 5.1 Dateien verschieben

1. `git mv src/lib/components/race/RaceGame.svelte src/lib/components/game/GameRun.svelte`
2. `git mv src/lib/components/race/RaceStart.svelte src/lib/components/game/GameStart.svelte`
3. In `GameRun.svelte` die Imports anpassen:
   `'./RaceTrack.svelte'` → `'../race/RaceTrack.svelte'`, `'./RaceCar.svelte'` →
   `'../race/RaceCar.svelte'`, `'./HintVisual.svelte'` → `'../race/HintVisual.svelte'`.
   (`'../Icon.svelte'` usw. bleiben gleich, der Ordner liegt auf derselben Ebene.)
4. In `GameStart.svelte`: `'./RaceCar.svelte'` → `'../race/RaceCar.svelte'`.
5. In `src/routes/ueben/spiel/[assignmentId]/+page.svelte` die Imports auf
   `#lib/components/game/GameStart.svelte` und `#lib/components/game/GameRun.svelte` ändern und
   die Komponenten `GameStart` / `GameRun` nennen. `npm run check` muss grün sein, bevor es weitergeht.

### 5.2 `GameRun.svelte` – Script

1. Imports ergänzen:

   ```ts
   import RocketStage from '../rocket/RocketStage.svelte';
   import AlienPhoto from '../rocket/AlienPhoto.svelte';
   import MazeStage from '../maze/MazeStage.svelte';
   import MazeCertificate from '../maze/MazeCertificate.svelte';
   import ScenarioIcon from './ScenarioIcon.svelte';
   import { SCENARIOS, awardFor, type GameScenario } from '#lib/domain/scenarios.ts';
   import { MAZE_WORLDS, buildMaze, walk, type Branch } from '#lib/domain/maze.ts';
   import { alienById } from '#lib/domain/aliens.ts';
   ```

2. **Direkt nach** `const mode = $derived(view.mode);` einfügen:

   ```ts
   const scenario = $derived<GameScenario>(payload.scenario ?? 'race');
   const T = $derived(SCENARIOS[scenario].texts);
   /** Prize of a finished run in this game (photo, certificate or trophy). */
   const awardKind = $derived(view.status === 'finished' ? awardFor(scenario, mode) : null);
   const award = $derived(payload.award);
   ```

3. Die Zeile `const trophyKind = $derived(view.status === 'finished' ? trophyFor(mode) : null);`
   ersetzen durch:

   ```ts
   const trophyKind = $derived(
   	scenario === 'race' && view.status === 'finished' ? trophyFor(mode) : null
   );
   ```

4. **Nach** dem `$derived.by` für `cars` (vor dem `$effect` mit `cur?.flash`) einfügen:

   ```ts
   // ---- labyrinth ----
   const mazeLayout = $derived(
   	payload.maze ? buildMaze(payload.maze.seed, payload.maze.world, view.uniqueTasks) : null
   );
   /** Obstacles in front of the exit for tasks that come again after a mistake. */
   const repeats = $derived(Math.max(0, view.total - view.uniqueTasks - view.bonus));
   const mazeWay = $derived(
   	mazeLayout && payload.maze ? walk(mazeLayout, payload.maze.choices, repeats) : null
   );
   /** The avatar stands at a fork: the child chooses the way before the next task. */
   const atFork = $derived(
   	view.status === 'running' &&
   		mazeWay !== null &&
   		mazeWay.openFork !== null &&
   		view.done >= mazeWay.stops.length
   );
   /** The avatar walks to the next obstacle; the task appears when it has arrived. */
   let walking = $state(false);
   let walkTimer: ReturnType<typeof setTimeout> | undefined;
   let lastSpot = '';
   $effect(() => {
   	if (scenario !== 'maze') return;
   	const spot = `${view.done}|${payload.maze?.choices.length ?? 0}`;
   	untrack(() => {
   		if (lastSpot && spot !== lastSpot && !calm && view.status === 'running') {
   			walking = true;
   			clearTimeout(walkTimer);
   			walkTimer = setTimeout(() => (walking = false), 2000);
   		}
   		lastSpot = spot;
   	});
   });
   const hideTask = $derived(scenario === 'maze' && (walking || atFork));
   $effect(() => {
   	// the time for the answer starts when the task is visible
   	if (scenario === 'maze' && !hideTask) untrack(() => (taskStart = performance.now()));
   });
   $effect(() => {
   	if (atFork && settings.readAloud === 'auto') untrack(() => speak('Welchen Weg nimmst du?'));
   });
   function arrived() {
   	walking = false;
   	clearTimeout(walkTimer);
   }
   async function choose(branch: Branch) {
   	if (busy || !mazeWay || mazeWay.openFork === null) return;
   	unlockMedia();
   	await send({ type: 'choose', fork: mazeWay.openFork, branch });
   }
   ```

5. In `onDestroy(() => { … })` innerhalb des `if` ergänzen: `clearTimeout(walkTimer);`
6. In `loop()` die Bedingung für den Timeout um `!hideTask &&` ergänzen:
   `if (cur && !hideTask && taskRemaining !== null && …)`.
7. In `submit`: `if (!cur || busy || value === '' || veiled) return;` →
   `if (!cur || busy || value === '' || veiled || hideTask) return;`
8. In `press`: `if (busy || !cur || veiled) return;` → `if (busy || !cur || veiled || hideTask) return;`

### 5.3 `GameRun.svelte` – Texte (Suchen → Ersetzen)

| Vorher                                                                                             | Nachher                                        |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| ``text = `Boxenstopp! Hier ist ein Tipp.`;``                                                       | `text = T.hint;`                               |
| `'Dieses Rennen ist abgelaufen.'`                                                                  | `'Diese Übung ist abgelaufen.'`                |
| in `endText`: ``return `Motorschaden! ${FAILED_TEXT}`;``                                           | ``return `${T.failedTitle} ${T.failedText}`;`` |
| in `endText`: `if (lostToClock) return TIME_LOST_TEXT;`                                            | `if (lostToClock) return T.timeLost;`          |
| in `endText` die zwei letzten Zeilen (`const prize …` und `return \`Geschafft! Du bist im Ziel.…`) | siehe unten                                    |
| `` `Der ${CLOCK_OPPONENT} liegt vorn – gib Gas!` `` und `'Du liegst vorn!'`                        | `T.leadOpponent` und `T.leadMe`                |
| `<p>Der {CLOCK_OPPONENT} fährt weiter.</p>`                                                        | `<p>{T.opponentGoesOn}</p>`                    |
| `label="Weiterfahren"` (im Dialog „Möchtest du aufhören?“)                                         | `label={T.goOn}`                               |
| `<p class="big-text">Motorschaden!</p>`                                                            | `<p class="big-text">{T.failedTitle}</p>`      |
| `<p>{FAILED_TEXT}</p>`                                                                             | `<p>{T.failedText}</p>`                        |
| `<p class="lost-text">{TIME_LOST_TEXT}</p>`                                                        | `<p class="lost-text">{T.timeLost}</p>`        |
| `label="Nochmal fahren"`                                                                           | `label={T.again}`                              |

Die letzten zwei Zeilen von `endText` ersetzen durch:

```ts
const prize = awardKind ? ` ${T.won(awardKind)}` : '';
return `${T.finished}${prize} ${r.firstTry} von ${r.tasks} Aufgaben waren sofort richtig.`;
```

(Beim Rennen ergibt das exakt den bisherigen Satz.) Danach unbenutzte Imports aus
`#lib/domain/modes.ts` entfernen (`CLOCK_OPPONENT`, `FAILED_TEXT`, `TIME_LOST_TEXT`); `TROPHY_WON`,
`MODE_LABEL`, `clock`, `clockPrecise`, `trophyFor` bleiben.

### 5.4 `GameRun.svelte` – Spielfläche

Den kompletten Block `<div class="track-wrap"> … </div>` ersetzen durch:

```svelte
<div class="track-wrap">
	{#if scenario === 'rocket'}
		<RocketStage
			fraction={progress.current}
			ghost={mode === 'record' && payload.ghost ? ghostAt(runElapsed) : null}
			cloud={mode === 'time' ? clockFraction : null}
			status={view.status}
			alien={award?.meta.species
				? { species: award.meta.species, pose: award.meta.pose ?? 'wave' }
				: null}
			{calm}
			heightVh={trackHeight}
		/>
	{:else if scenario === 'maze' && mazeLayout && payload.maze}
		<MazeStage
			layout={mazeLayout}
			choices={payload.maze.choices}
			done={view.done}
			{repeats}
			status={view.status}
			{calm}
			heightVh={trackHeight}
			onarrive={arrived}
		/>
	{:else}
		<RaceTrack {cars} {calm} heightVh={trackHeight} />
		{#if trophyKind}
			<div class="trophy-pop" aria-hidden="true">
				<div class="trophy-glow"><Trophy kind={trophyKind} /></div>
			</div>
		{/if}
	{/if}
	{#if timeLead}
		<p class="lead" class:me={timeLead === 'me'}>
			{timeLead === 'me' ? T.leadMe : T.leadOpponent}
		</p>
	{/if}
	<div class="legend">
		{#if scenario === 'race'}
			<span class="me"><RaceCar model={car.model} color={car.color} size={34} /> {name}</span>
			{#if mode === 'record' && payload.ghost && best}
				<span
					><RaceCar model={car.model} color={car.color} size={34} ghost /> deine Bestzeit ({clockPrecise(
						best.durationMs
					)})</span
				>
			{/if}
			{#if mode === 'time'}
				<span
					><RaceCar model="monster" color="monster" size={34} />
					{T.opponent} (Ziel: {clock(settings.targetTime * 1000)})</span
				>
			{/if}
		{:else if scenario === 'rocket'}
			<span class="me"><ScenarioIcon scenario="rocket" size={30} /> {name}</span>
			{#if mode === 'record' && payload.ghost && best}
				<span>Geisterrakete: deine Bestzeit ({clockPrecise(best.durationMs)})</span>
			{/if}
			{#if mode === 'time'}
				<span>{T.opponent} (in {clock(settings.targetTime * 1000)} da)</span>
			{/if}
		{:else if mazeLayout}
			<span class="me">{name} · {MAZE_WORLDS[mazeLayout.world].label}</span>
		{/if}
	</div>
</div>
```

### 5.5 `GameRun.svelte` – Abzweigung, Aufgabe verdecken, Ende

1. **Abzweigung:** Direkt **vor** der Zeile `{:else if cur}` (im `<section class="panel">`)
   einfügen:

   ```svelte
   			{:else if atFork}
   				<div class="center stack" aria-live="polite">
   					<p class="big-text">Welchen Weg nimmst du?</p>
   					<p>Schau auf die Hindernisse: Auf einem Weg ist eines weniger.</p>
   					<div class="row center-row">
   						<IconButton
   							icon="up"
   							label="Oberer Weg"
   							primary
   							large
   							disabled={busy}
   							onclick={() => choose(0)}
   						/>
   						<IconButton
   							icon="down"
   							label="Unterer Weg"
   							primary
   							large
   							disabled={busy}
   							onclick={() => choose(1)}
   						/>
   					</div>
   				</div>
   ```

2. **Aufgabe verdecken, solange der Avatar läuft:**
   - `<div class="task stage">` → `<div class="task stage" class:veiled={hideTask}>`
   - `<div class="task">` → `<div class="task" class:veiled={hideTask}>`
   - Bei den Zifferntasten `disabled={busy}` → `disabled={busy || hideTask}` (die Taste `0` und
     die 9 Zifferntasten); beim Haken `disabled={busy || input === ''}` →
     `disabled={busy || input === '' || hideTask}`; bei den Auswahlknöpfen
     `disabled={busy || disabled}` → `disabled={busy || disabled || hideTask}`.

3. **Ende (Preis anzeigen):** Im letzten `{:else}`-Zweig der Ende-Anzeige (der mit
   `{#if trophyKind}<div class="won"><Trophy kind={trophyKind} size={64} /></div>`) den Teil vom
   ersten `{#if trophyKind}` bis einschließlich des zweiten `{/if}` nach „Du hast einen … gewonnen!“
   ersetzen durch:

   ```svelte
   {#if trophyKind}
   	<div class="won">
   		<Trophy kind={trophyKind} size={64} />
   	</div>
   {:else if scenario === 'rocket' && awardKind && award?.meta.species}
   	<div class="won" class:delayed={!calm}>
   		<AlienPhoto
   			species={award.meta.species}
   			pose={award.meta.pose ?? 'wave'}
   			kind={awardKind}
   			size={220}
   			animate={!calm}
   			label
   		/>
   	</div>
   {:else if scenario === 'maze' && awardKind && award?.meta.seed !== undefined}
   	<div class="won">
   		<MazeCertificate
   			seed={award.meta.seed}
   			world={award.meta.world ?? 0}
   			n={award.meta.n ?? view.uniqueTasks}
   			choices={award.meta.choices ?? []}
   			kind={awardKind}
   			size={220}
   			label
   		/>
   	</div>
   {:else}
   	<div class="flag"><Icon name="flag" size={72} /></div>
   {/if}
   <p class="big-text">
   	{#if view.status === 'timeUp'}
   		Die Zeit ist um!
   	{:else}
   		Geschafft!
   	{/if}
   </p>
   {#if trophyKind}
   	<p class="won-text">
   		Du hast einen <strong>{TROPHY_WON[trophyKind]}</strong> gewonnen!
   	</p>
   {:else if awardKind}
   	<p class="won-text">{T.won(awardKind)}</p>
   	{#if scenario === 'rocket' && award?.meta.species}
   		<p>
   			{#if award.meta.isNew}
   				Neu entdeckt: <strong>{alienById(award.meta.species).name}</strong>!
   			{:else}
   				Du hast <strong>{alienById(award.meta.species).name}</strong> wiedergesehen.
   			{/if}
   		</p>
   	{/if}
   {/if}
   ```

   Falls `svelte-check` in diesem Block „possibly undefined“ für `award.meta.seed` oder
   `award.meta.species` meldet: an dieser Stelle `award!.meta.seed!` bzw. `award!.meta.species!`
   schreiben. Sonst nichts ändern.

4. Im selben Zweig die Bedingung `{#if mode === 'flawless' && view.status === 'finished' && !best}`
   ersetzen durch
   `{#if mode === 'flawless' && view.status === 'finished' && !best && SCENARIOS[scenario].modes.includes('record')}`
5. Im Zweig `{:else if mode === 'record' && view.status === 'finished' && view.result}` als
   **erste** Zeile einfügen:

   ```svelte
   {#if scenario === 'rocket' && awardKind && award?.meta.species}
   	<div class="won" class:delayed={!calm}>
   		<AlienPhoto
   			species={award.meta.species}
   			pose={award.meta.pose ?? 'wave'}
   			kind={awardKind}
   			size={180}
   			label
   		/>
   	</div>
   {/if}
   ```

6. Im `<style>` ergänzen (das Foto erscheint erst nach dem Kamerablitz der Spielfläche):

   ```css
   .won.delayed {
   	animation: appear 0.4s ease-out 3.2s both;
   }
   @keyframes appear {
   	from {
   		opacity: 0;
   		transform: scale(0.8);
   	}
   }
   @media (prefers-reduced-motion: reduce) {
   	.won.delayed {
   		animation: none;
   	}
   }
   ```

### 5.6 `GameStart.svelte`

1. Imports ergänzen: `import ScenarioIcon from './ScenarioIcon.svelte';`,
   `import AwardBadge from './AwardBadge.svelte';`,
   `import { SCENARIOS, awardFor, type GameScenario } from '#lib/domain/scenarios.ts';`
2. In `Props` nach `setName: string;` einfügen: `scenario: GameScenario;` und in der Destrukturierung
   `scenario,` ergänzen.
3. `const kind = $derived(trophyFor(mode));` ersetzen durch:

   ```ts
   const kind = $derived(awardFor(scenario, mode));
   const T = $derived(SCENARIOS[scenario].texts);
   ```

4. `<RaceCar model={car.model} color={car.color} size={150} label="Dein Auto" />` ersetzen durch:

   ```svelte
   {#if scenario === 'race'}
   	<RaceCar model={car.model} color={car.color} size={150} label="Dein Auto" />
   {:else}
   	<ScenarioIcon {scenario} size={150} label />
   {/if}
   ```

5. `{#if kind}<Trophy {kind} />{:else}<Icon name="stopwatch" size={40} />{/if}` ersetzen durch
   `<AwardBadge {scenario} {kind} size={40} />`
6. `<p>Der {CLOCK_OPPONENT} fährt in {clock(targetTime * 1000)} ins Ziel.</p>` ersetzen durch
   `<p>{T.timeStart(clock(targetTime * 1000))}</p>`
7. `label="Weiterfahren"` ersetzen durch `label={T.goOn}`.
8. Unbenutzte Imports entfernen (`Trophy`, `Icon`, `CLOCK_OPPONENT`, `trophyFor`), soweit ESLint
   sie meldet.
9. In `src/routes/ueben/spiel/[assignmentId]/+page.svelte` dem `<GameStart …>` das Attribut
   `scenario={data.scenario}` geben.

**Abnahme Phase 5:** check/test/lint grün. Manuell im Browser (mit Testdaten): Rennen unverändert;
Rakete tankt, Wolke rückt in Stufen vor, Leck bei Fehlerfrei, nach dem Start Planet und Foto;
Labyrinth: Avatar läuft erst nach richtiger Antwort, Aufgabe erscheint erst am Hindernis,
Abzweigungsknöpfe erscheinen, Mauer bei Fehlerfrei, Urkunde am Ende. Reizarmer Modus: keine
Bewegung. Tablet-Hochformat und Querformat prüfen (Tastatur bleibt an ihrer Stelle).
**Commit:** `Games: one game view for race, rocket and labyrinth`

---

## Phase 6 – Kinder-Startseite (`src/routes/ueben/+page.svelte`)

1. Script komplett ersetzen durch:

   ```svelte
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
   ```

2. Im Markup:
   - `<h2>Deine Rennen</h2>` → `<h2>Deine Übungen</h2>`
   - `{#each data.races as r (r.setId)}` → `{#each data.races as r (r.key)}`;
     `{@const isOpen = open === r.setId}` → `{@const isOpen = open === r.key}`;
     `aria-controls="modes-{r.setId}"` → `aria-controls="modes-{r.key}"`;
     `onclick={() => toggle(r.setId)}` → `onclick={() => toggle(r.key)}`;
     `id="modes-{r.setId}"` → `id="modes-{r.key}"`.
   - Direkt **nach** `<span class="arrow" …>…</span>` einfügen:
     `<span class="sc"><ScenarioIcon scenario={r.scenario} size={44} label /></span>`
   - `{#if !isOpen}` (vor `<span class="cups">`) → `{#if !isOpen && r.scenario !== 'choice'}`
   - In den Mini-Pokalen: die Zeile `{@const kind = trophyFor(v.mode)}` löschen und
     `{#if kind}<Trophy {kind} size={30} />{:else}<Icon name="stopwatch" size={28} />{/if}` ersetzen
     durch `<AwardBadge scenario={v.scenario} kind={awardFor(v.scenario, v.mode)} size={30} />`
   - Im `<div class="modes" …>` **als erstes** einfügen:

     ```svelte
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
     ```

   - `{#each r.variants as v (v.assignmentId + v.mode)}` **im** `.modes`-Block →
     `{#each variantsOf(r) as v (v.assignmentId + v.mode)}`
   - `{@const kind = trophyFor(v.mode)}` (im `.modes`-Block) →
     `{@const kind = awardFor(v.scenario, v.mode)}`
   - Text „Fahre zuerst einmal „Fehlerfrei“, dann kannst du deine Bestzeit jagen.“ →
     `{SCENARIOS[v.scenario].texts.recordLocked}`
   - Beide Pokal-Stellen im `.modes`-Block (`<span class="cup"><Icon name="stopwatch" size={34} /></span>`
     und `{#if kind}<span class="cup"><Trophy {kind} /></span>{:else}…{/if}`) ersetzen durch
     `<span class="cup"><AwardBadge scenario={v.scenario} {kind} size={34} /></span>`
   - `{MODE_HELP[v.mode]}` → `{SCENARIOS[v.scenario].texts.modeHelp[v.mode]}`
   - Der Link (`href`) ist seit Phase 4 schon richtig; die `aria-label` unverändert lassen
     (E2E-Tests suchen „<Set> – Normal“).
3. `<style>` ergänzen:

   ```css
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
   ```

**Abnahme Phase 6:** check/test/lint grün. Ein Set als Rennen + Rakete + „Kind wählt“ zugewiesen
→ drei Karten mit Symbol; die Auswahl-Karte zeigt drei Spielknöpfe, darunter die Bearbeitungsarten
des gewählten Spiels; das Labyrinth zeigt nur Normal und Fehlerfrei.
**Commit:** `Games: one card per set and game on the child's home page, the child chooses the game`

---

## Phase 7 – Lehrkraft

### 7.1 `src/lib/components/ModePicker.svelte`

1. Imports: `MODE_HELP` durch `MODE_TEACHER_HELP` ersetzen und
   `import type { AssignScenario } from '#lib/domain/scenarios.ts';` ergänzen.
2. In `Props` ergänzen:

   ```ts
   		/** Games of the assignment: the labyrinth has no timed modes. */
   		scenarios?: AssignScenario[];
   ```

   und in der Destrukturierung `scenarios = ['race']`.

3. Nach den Props-Zeilen einfügen:

   ```ts
   const mazeOnly = $derived(scenarios.length > 0 && scenarios.every((s) => s === 'maze'));
   const withMaze = $derived(scenarios.includes('maze') && !mazeOnly);
   const shown = $derived(
   	mazeOnly ? RUN_MODES.filter((m) => m === 'normal' || m === 'flawless') : RUN_MODES
   );
   ```

4. `<legend>Rennarten</legend>` → `<legend>Bearbeitungsarten</legend>`
5. Den Absatz darunter ersetzen durch:

   ```svelte
   <p class="muted small">
   	Das Kind kann nur die angehakten Bearbeitungsarten nutzen. Für jede Art bekommt es einen
   	eigenen Preis (Pokal, Foto oder Urkunde). „Bestzeit jagen“ braucht eine Bestzeit aus
   	„Fehlerfrei“ im selben Spiel. Eine Eingabe ist alles, was das Kind mit dem Haken bestätigt;
   	abgebrochene Läufe zählen nicht für die Zeit.
   </p>
   {#if withMaze}
   	<p class="muted small">
   		Im Labyrinth gibt es nur „Normal“ und „Fehlerfrei“. Die anderen Arten gelten dort nicht.
   	</p>
   {/if}
   ```

6. `{#each RUN_MODES as m (m)}` → `{#each shown as m (m)}`; `{MODE_HELP[m]}` → `{MODE_TEACHER_HELP[m]}`.

### 7.2 Zuweisen auf der Set-Seite

1. `src/routes/lehrkraft/sets/[id]/+page.svelte`:
   - Imports: `import ScenarioPicker from '#lib/components/ScenarioPicker.svelte';`,
     `import ScenarioIcon from '#lib/components/game/ScenarioIcon.svelte';`,
     `import { scenarioLabel, type AssignScenario } from '#lib/domain/scenarios.ts';`
   - Im Script: `let scenarios = $state<AssignScenario[]>(['race']);`
   - Im Formular „Neu zuweisen“ **vor** `{#key pickerKey}` einfügen:
     `<ScenarioPicker bind:selected={scenarios} />`
   - `<ModePicker` um das Attribut `{scenarios}` ergänzen.
   - Den Zuweisen-Knopf sperren, wenn kein Spiel gewählt ist:
     `disabled={data.items.length === 0}` → `disabled={data.items.length === 0 || scenarios.length === 0}`
   - In der Tabelle der Zuweisungen: im Kopf vor `<th>Rennarten</th>` die Spalte `<th>Spiel</th>`
     einfügen und in der Zeile vor `<td>{a.modes.map(…)}</td>` die Zelle
     `<td class="game"><ScenarioIcon scenario={a.scenario} size={28} /> {scenarioLabel(a.scenario)}</td>`.
2. `src/routes/lehrkraft/sets/[id]/+page.server.ts` (Aktion `assign`): Import
   `import { cleanScenarios } from '#lib/domain/scenarios.ts';` und im `assign(…)`-Aufruf nach
   `modes: …,` die Zeile `scenarios: cleanScenarios(strs(form, 'scenario')),` einfügen.

### 7.3 Mehrere Sets zuweisen (`src/routes/lehrkraft/sets/zuweisen/…`)

1. `+page.svelte`: wie oben `ScenarioPicker` importieren, `let scenarios = $state<AssignScenario[]>(['race']);`,
   im Formular **vor** `<h2>Für wen?</h2>` `<ScenarioPicker bind:selected={scenarios} />` einfügen,
   den Knopf mit `disabled={selectedStudents.length === 0 || scenarios.length === 0}` sperren und
   den Hinweistext oben ersetzen durch:

   ```svelte
   <p class="muted small">
   	Es gelten die Einstellungen der Sets. Alle Bearbeitungsarten der gewählten Spiele werden
   	freigegeben (im Labyrinth nur „Normal“ und „Fehlerfrei“), die Zielzeit für „Gegen die Zeit“
   	wird nach der typischen Zeit pro Eingabe vorgeschlagen. Zum Anpassen danach die Zuweisung auf
   	der Seite „Zuweisungen“ öffnen.
   </p>
   ```

2. `+page.server.ts`: `cleanScenarios` importieren, im `assign(…)` nach `modes: [...RUN_MODES],`
   einfügen: `scenarios: cleanScenarios(strs(form, 'scenario')),`. Die Erfolgsmeldung bleibt.

### 7.4 Zuweisung bearbeiten (`src/routes/lehrkraft/zuweisungen/[id]/+page.svelte`)

1. Imports: `ScenarioIcon` und `import { scenarioLabel } from '#lib/domain/scenarios.ts';`
2. **Nach** der `<h1>`-Zeile einfügen:

   ```svelte
   <p class="row">
   	<ScenarioIcon scenario={a.assignment.scenario} size={36} />
   	<span>Spiel: <strong>{scenarioLabel(a.assignment.scenario)}</strong></span>
   	<span class="muted small">(für ein anderes Spiel eine neue Zuweisung anlegen)</span>
   </p>
   ```

3. `<ModePicker` um `scenarios={[a.assignment.scenario]}` ergänzen.

### 7.5 Kind-Seite (`src/routes/lehrkraft/kinder/[id]/…`)

1. `+page.server.ts`:
   - Imports: `import { alienAlbum, unlockAliens } from '#lib/server/services/aliens.ts';`
   - In `load` nach `const races = …` einfügen:
     `const { seen, available, max } = await alienAlbum(db(), student.id);` und in **beiden**
     zurückgegebenen Objekten (Gast und Besitzer:in) `aliens: { seen, available, max },` ergänzen.
   - Neue Aktion in `actions`:

     ```ts
     	unlockAliens: async (event) => {
     		const teacherId = requireTeacher(event);
     		return guarded(async () => {
     			await unlockAliens(db(), teacherId, event.params.id);
     			return { aliensUnlocked: true };
     		});
     	},
     ```

2. `+page.svelte`:
   - Imports: `ScenarioIcon` und `import { scenarioLabel } from '#lib/domain/scenarios.ts';`
   - In der Liste der Zuweisungen (`<li class:archived={a.archived}>`) als erstes Kind einfügen:

     ```svelte
     <span class="game" title={scenarioLabel(a.scenario)}
     	><ScenarioIcon scenario={a.scenario} size={28} label /></span
     >
     ```

     und nach `<span class="muted">{a.runs} Rennen</span>`:

     ```svelte
     {#if a.best && a.scenario !== 'race'}
     	<span class="muted">Bestzeit: <strong>{clockPrecise(a.best.durationMs)}</strong></span>
     {/if}
     ```

   - **Nach** der `<section>` mit der Überschrift „Rennen“ eine neue Section einfügen:

     ```svelte
     {#if data.aliens.seen > 0}
     	<section class="card stack">
     		<h2>Außerirdische (Raketenstart)</h2>
     		<p>{data.aliens.seen} von {data.aliens.available} Arten gesichtet.</p>
     		{#if data.aliens.seen >= data.aliens.available && data.aliens.available < data.aliens.max}
     			<form method="POST" action="?/unlockAliens" use:enhance class="row">
     				<button class="btn">10 neue Arten freischalten</button>
     			</form>
     		{:else if data.aliens.seen >= data.aliens.max}
     			<p class="muted small">Alle {data.aliens.max} Arten sind entdeckt.</p>
     		{:else}
     			<p class="muted small">
     				Neue Arten lassen sich freischalten, wenn das Kind alle bisherigen entdeckt hat.
     			</p>
     		{/if}
     		{#if form && 'aliensUnlocked' in form && form.aliensUnlocked}
     			<p class="success" role="status">Freigeschaltet.</p>
     		{/if}
     		{#if form && 'error' in form && form.error}<p class="error" role="alert">
     				{form.error}
     			</p>{/if}
     	</section>
     {/if}
     ```

     Überschrift „Rennen“ und „{a.runs} Rennen“ **nicht** umbenennen (S26).

### 7.6 Auswertung (`src/routes/lehrkraft/kinder/[id]/auswertung/+page.svelte`)

1. Import: `import { scenarioLabel } from '#lib/domain/scenarios.ts';`
2. Im Tabellenkopf nach `<th>Set</th>` einfügen: `<th>Spiel</th>`
3. In der Zeile nach `<td>{run.setName}</td>` einfügen: `<td>{scenarioLabel(run.scenario)}</td>`

**Abnahme Phase 7:** check/test/lint grün. Manuell: Set mit Häkchen „Raketenstart“ und
„Labyrinth“ zuweisen → in der Tabelle zwei Zeilen mit Spiel; Labyrinth-Zeile zeigt nur Normal und
Fehlerfrei; Zuweisung öffnen → Spiel wird angezeigt, Zeit-Arten fehlen beim Labyrinth.
**Commit:** `Games: choose games when assigning, show the game to the teacher, unlock aliens`

---

## Phase 8 – Vitrine

### 8.1 Übersicht (`src/routes/ueben/vitrine/…`)

1. `+page.server.ts` ersetzen durch:

   ```ts
   import type { PageServerLoad } from './$types';
   import { db, requireStudent } from '#lib/server/auth/guard.ts';
   import { listTrophies } from '#lib/server/services/trophies.ts';
   import { alienAlbum } from '#lib/server/services/aliens.ts';

   export const load: PageServerLoad = async (event) => {
   	const id = requireStudent(event);
   	const [trophies, album] = await Promise.all([listTrophies(db(), id), alienAlbum(db(), id)]);
   	return { trophies, album };
   };
   ```

2. `+page.svelte`, Script:
   - Imports: `Alien` (`#lib/components/rocket/Alien.svelte`), `MazeCertificate`,
     `AwardBadge`, `ScenarioIcon`; aus `scenarios.ts`: `SCENARIOS`, `gameOf`, `isGameScenario`,
     `scenarioLabel`, `scenarioOrder`. Imports von `RaceCar` und `Trophy` entfernen, wenn unbenutzt.
   - `const KINDS: TrophyKind[] = ['bronze', 'silver', 'gold'];` ersetzen durch:

     ```ts
     /** Prizes counted on the board: the labyrinth has no gold seal. */
     const kindsOf = (id: string): TrophyKind[] =>
     	id === 'maze' ? ['bronze', 'silver'] : ['bronze', 'silver', 'gold'];
     const countLabel = (id: string, kind: TrophyKind, n: number) =>
     	id === 'race' || !isGameScenario(id)
     		? trophyCount(kind, n)
     		: `${SCENARIOS[id].texts.awardLabel(kind)}: ${n}`;
     ```

   - Im `boards`-Derived `KINDS.map(` → `kindsOf(id).map(`.
3. `+page.svelte`, Markup: den Inhalt von `{#each boards as b (b.id)} … {/each}` ersetzen durch:

   ```svelte
   {#each boards as b (b.id)}
   	<section class="scenario" aria-labelledby="sc-{b.id}">
   		<div class="board">
   			<h2 id="sc-{b.id}">
   				{#if isGameScenario(b.id)}<ScenarioIcon scenario={b.id} size={64} />{/if}
   				{scenarioLabel(b.id)}
   			</h2>
   			{#if b.id === 'rocket'}
   				<p class="album-count">
   					{data.album.seen} von {data.album.available} Außerirdischen gesichtet
   				</p>
   			{:else}
   				<ul class="counts">
   					{#each b.counts as c (c.kind)}
   						<li class:none={c.n === 0} aria-label={countLabel(b.id, c.kind, c.n)}>
   							<span class="mini"><AwardBadge scenario={gameOf(b.id)} kind={c.kind} /></span>
   							<span class="n" aria-hidden="true">× {c.n}</span>
   						</li>
   					{/each}
   				</ul>
   			{/if}
   		</div>

   		{#if b.id === 'rocket'}
   			<ul class="album">
   				{#each data.album.species as a (a.id)}
   					<li>
   						{#if a.seen}
   							<a class="slot" href="/ueben/vitrine/alien/{a.id}">
   								<Alien species={a.id} pose="wave" label={a.name} />
   								<span class="set">{a.name}</span>
   								<span class="meta">{a.photos} {a.photos === 1 ? 'Foto' : 'Fotos'}</span>
   							</a>
   						{:else}
   							<div class="slot unseen">
   								<Alien species={a.id} silhouette label="?" />
   								<span class="set" aria-hidden="true">?</span>
   							</div>
   						{/if}
   					</li>
   				{/each}
   			</ul>
   		{:else}
   			<div class="shelf">
   				<!-- bisheriger Inhalt von .shelf unverändert, nur die Zeile mit .cup ersetzen: -->
   			</div>
   		{/if}
   	</section>
   {/each}
   ```

   Im bisherigen `.shelf`-Inhalt die Zeile `<div class="cup">…</div>` ersetzen durch:

   ```svelte
   <div class="cup">
   	{#if b.id === 'maze' && t.meta.seed !== undefined}
   		<MazeCertificate
   			seed={t.meta.seed}
   			world={t.meta.world ?? 0}
   			n={t.meta.n ?? 1}
   			choices={t.meta.choices ?? []}
   			kind={t.kind}
   			label
   		/>
   	{:else}
   		<AwardBadge scenario={gameOf(b.id)} kind={t.kind} label />
   	{/if}
   </div>
   ```

   **Wichtig:** Das HTML-Kommentar im Block oben ist nur ein Platzhalter für den bisherigen
   `.shelf`-Inhalt (Pfeil links, `<ul class="band">…</ul>`, Pfeil rechts). Diesen Inhalt
   unverändert hineinkopieren.

4. Leertext ersetzen durch:
   `Hier ist noch Platz für Pokale, Fotos und Urkunden. Schaffe eine Übung bis zum Ende und hol dir deinen ersten Preis!`
5. `<style>` ergänzen:

   ```css
   .album-count {
   	margin: 0;
   	font-size: 1.3rem;
   	font-weight: 800;
   }
   .album {
   	list-style: none;
   	margin: var(--space-3) 0 0;
   	padding: var(--space-3);
   	display: grid;
   	grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
   	gap: var(--space-3);
   	background: #1f2a4d;
   	border-radius: 1rem;
   }
   .slot {
   	display: flex;
   	flex-direction: column;
   	align-items: center;
   	gap: var(--space-1);
   	padding: var(--space-2);
   	border-radius: 0.8rem;
   	background: #2c3a66;
   	color: #fff;
   	text-decoration: none;
   	text-align: center;
   	height: 100%;
   }
   a.slot:hover,
   a.slot:focus-visible {
   	background: #3b4c80;
   }
   .slot .meta {
   	color: #c8d2f0;
   }
   .slot.unseen {
   	background: #26325a;
   }
   ```

   (`.set` und `.meta` gibt es schon; sie gelten mit.)

### 8.2 Neu: Fotos einer Art (`src/routes/ueben/vitrine/alien/[species]/`)

`+page.server.ts`:

```ts
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db, requireStudent } from '#lib/server/auth/guard.ts';
import { alienPhotos } from '#lib/server/services/aliens.ts';

export const load: PageServerLoad = async (event) => {
	const studentId = requireStudent(event);
	const data = await alienPhotos(db(), studentId, event.params.species);
	if (!data) error(404, 'Diesen Außerirdischen hast du noch nicht gesehen.');
	return data;
};
```

`+page.svelte`:

```svelte
<script lang="ts">
	import Alien from '#lib/components/rocket/Alien.svelte';
	import AlienPhoto from '#lib/components/rocket/AlienPhoto.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import { dateTime } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.species.name} – Antonia</title></svelte:head>

<main class="alien-page">
	<p class="row">
		<IconButton icon="trophy" label="Zur Vitrine" href="/ueben/vitrine" />
		<IconButton icon="home" label="Zur Übersicht" href="/ueben" />
	</p>
	<header class="head">
		<div class="pic"><Alien species={data.species.id} pose="wave" /></div>
		<div>
			<h1>{data.species.name}</h1>
			<p>{data.photos.length} {data.photos.length === 1 ? 'Foto' : 'Fotos'}</p>
		</div>
	</header>
	<ul class="photos">
		{#each data.photos as p (p.id)}
			<li>
				<a href="/ueben/vitrine/{p.id}">
					<AlienPhoto species={data.species.id} pose={p.pose} kind={p.kind} label />
					<span class="set">{p.setName}</span>
					<span class="meta">{dateTime(p.earnedAt)} Uhr{p.isNew ? ' · neu entdeckt' : ''}</span>
				</a>
			</li>
		{/each}
	</ul>
</main>

<style>
	.alien-page {
		max-width: 60rem;
		margin: 0 auto;
		padding: var(--space-4);
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.pic {
		width: 7rem;
	}
	.photos {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: var(--space-4);
	}
	.photos a {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		color: inherit;
		text-decoration: none;
		text-align: center;
	}
	.set {
		font-weight: 700;
	}
	.meta {
		color: var(--color-muted);
		font-size: 0.85rem;
	}
</style>
```

### 8.3 Einzelner Preis (`src/routes/ueben/vitrine/[id]/+page.svelte`)

1. Imports: `AlienPhoto`, `MazeCertificate`.
2. `<div class="cup">…</div>` im Kopf ersetzen durch:

   ```svelte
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
   ```

3. Bei der Rakete unter der Überschrift einen Link zur Art ergänzen:

   ```svelte
   {#if t.scenario === 'rocket' && t.meta.species}
   	<p><a href="/ueben/vitrine/alien/{t.meta.species}">Alle Fotos dieser Art</a></p>
   {/if}
   ```

4. Text `Die Einzelheiten zu diesem Rennen sind nicht mehr gespeichert.` →
   `Die Einzelheiten zu dieser Übung sind nicht mehr gespeichert.`
5. CSS: `.cup.wide { width: 14rem; }` ergänzen (die bisherige `.cup`-Regel bleibt).

**Abnahme Phase 8:** check/test/lint grün. Vitrine: Tafel „Autorennen“ wie bisher (Zähler
„1 bronzener Pokal“), Tafel „Raketenstart“ als Album mit Umrissen und Zähler, Klick auf eine Art →
Fotos; Tafel „Labyrinth“ mit Urkunden und zwei Siegel-Zählern.
**Commit:** `Games: display case with photo album, alien pages and certificates`

---

## Phase 9 – E2E-Test, Doku, Abschluss

### 9.1 Neu: `tests/e2e/scenarios.e2e.ts`

```ts
/**
 * End-to-end: one set as rocket and labyrinth. The child launches the rocket, sees the alien in the
 * album and walks through the labyrinth. Every project uses its own names. Invented data only.
 */
import { expect, test, type Page } from '@playwright/test';
import { a11y, teacherLogin } from './helpers';

test.describe.configure({ mode: 'serial' });

let username = '';
let password = '';
let kidName = '';
let setName = '';

async function tap(page: Page, n: number) {
	for (const d of String(n)) await page.getByRole('button', { name: d, exact: true }).click();
	await page.getByRole('button', { name: 'Fertig' }).click();
}

test('teacher assigns one set as rocket and labyrinth', async ({ page }, testInfo) => {
	const project = testInfo.project.name.replace(/[^a-z0-9]/gi, '');
	kidName = `Rakete${project}`;
	setName = `Weltraum ${project}`;
	await teacherLogin(page);

	await page.goto('/lehrkraft/kinder/neu');
	await page.getByLabel('Vorname *').fill(kidName);
	username = await page.getByLabel('Benutzername *').inputValue();
	password = await page.getByLabel('Passwort *').inputValue();
	await page.getByRole('button', { name: 'Anlegen', exact: true }).click();
	await expect(page.getByText('Das Kind wurde angelegt.')).toBeVisible();

	await page.goto('/lehrkraft/sets/neu');
	await page.getByRole('radio', { name: 'Mal', exact: true }).check({ force: true });
	await page.getByLabel('5er', { exact: true }).check();
	await page.getByText('Feineinstellung').click();
	await page.getByLabel('Faktor bis').fill('2');
	await page.getByLabel('Anzahl der Aufgaben').fill('2');
	await page.getByRole('button', { name: 'Aufgaben erzeugen' }).click();
	await expect(page.getByRole('heading', { name: /Vorschau \(2 Aufgaben\)/ })).toBeVisible();
	await page.getByLabel('Name des Sets').fill(setName);
	await page.getByRole('button', { name: 'Set speichern' }).click();
	await expect(page.getByRole('heading', { name: setName })).toBeVisible();

	await page.getByRole('checkbox', { name: /^Autorennen/ }).uncheck();
	await page.getByRole('checkbox', { name: /^Raketenstart/ }).check();
	await page.getByRole('checkbox', { name: /^Labyrinth/ }).check();
	await page.getByLabel(kidName, { exact: true }).check();
	await page.getByRole('button', { name: 'Zuweisen' }).click();
	await expect(page.getByText('Zugewiesen.')).toBeVisible();
	await a11y(page);
});

test('the child launches the rocket and finds an alien', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Benutzername').fill(username);
	await page.getByLabel('Passwort', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await expect(page.getByRole('heading', { name: `Hallo ${kidName}!` })).toBeVisible();
	await a11y(page);

	await page.getByRole('button', { name: new RegExp(`Raketenstart.*${setName}`) }).click();
	await page.getByRole('link', { name: new RegExp(`${setName} – Normal`) }).click();
	await page.getByRole('button', { name: 'Los!' }).click();
	for (let i = 0; i < 2; i++) {
		const expr = page.locator('.expr');
		await expect(expr).toBeVisible({ timeout: 15_000 });
		await expect(page.locator('.msg.good')).toHaveCount(0, { timeout: 5000 });
		const [, a, b] = /(\d+)\s*·\s*(\d+)/.exec(await expr.innerText())!;
		await tap(page, Number(a) * Number(b));
		if (i === 0) await expect(page.locator('.msg.good')).toBeVisible();
	}
	await expect(page.getByText('Geschafft!')).toBeVisible({ timeout: 15_000 });
	await expect(page.getByText('Foto mit bronzenem Rahmen')).toBeVisible();
	await expect(page.getByText('Neu entdeckt:')).toBeVisible();

	await page.goto('/ueben/vitrine');
	await expect(page.getByRole('heading', { name: 'Raketenstart' })).toBeVisible();
	await expect(page.getByText('1 von 20 Außerirdischen gesichtet')).toBeVisible();
	await page.locator('.album a.slot').first().click();
	await expect(page.getByRole('img', { name: /^Foto: / })).toBeVisible();
	await a11y(page);
});

test('the child walks through the labyrinth and gets a certificate', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('Benutzername').fill(username);
	await page.getByLabel('Passwort', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Anmelden' }).click();
	await page.getByRole('button', { name: new RegExp(`Labyrinth.*${setName}`) }).click();
	await expect(
		page.getByRole('link', { name: new RegExp(`${setName} – Gegen die Zeit`) })
	).toHaveCount(0);
	await page.getByRole('link', { name: new RegExp(`${setName} – Normal`) }).click();
	await page.getByRole('button', { name: 'Los!' }).click();
	const done = page.getByText('Geschafft!');
	for (let i = 0; i < 40 && !(await done.isVisible()); i++) {
		const up = page.getByRole('button', { name: 'Oberer Weg' });
		if (await up.isVisible()) {
			await up.click();
			continue;
		}
		const expr = page.locator('.expr');
		if (!(await expr.isVisible())) {
			await page.waitForTimeout(300);
			continue;
		}
		await expect(page.locator('.msg.good')).toHaveCount(0, { timeout: 5000 });
		const text = await expr.innerText();
		const m = /(\d+)\s*·\s*(\d+)/.exec(text);
		if (!m) continue;
		await tap(page, Number(m[1]) * Number(m[2]));
		await expect(page.locator('.msg.good').or(done)).toBeVisible();
	}
	await expect(done).toBeVisible({ timeout: 15_000 });
	await expect(page.getByText('Urkunde mit bronzenem Siegel')).toBeVisible();
	await a11y(page);
});
```

Ausführen: `npm run test:e2e` (alle Projekte). Bei Fehlschlägen erst die Screenshots in
`test-results/` ansehen. Häufige Ursache: eine Beschriftung weicht vom Plan ab → Komponente an den
Plan anpassen, nicht den Test.

### 9.2 Dokumentation

1. `README.md`, Abschnitt „Bedienung in Kürze“: einen Punkt ergänzen:

   > **Spiele:** Beim Zuweisen wählt die Lehrkraft ein oder mehrere Spiele (Autorennen,
   > Raketenstart, Labyrinth) oder „Kind wählt das Spiel“. Pro Set und Spiel bekommt das Kind eine
   > eigene Karte. Im Labyrinth gibt es nur „Normal“ und „Fehlerfrei“. Beim Raketenstart sammelt das
   > Kind Fotos von Außerirdischen (20 Arten); hat es alle entdeckt, lassen sich auf der Kind-Seite
   > 10 weitere freischalten.

2. `docs/PLAN.md`:
   - Tabelle „Entscheidungen“: Zeile `Spiele | Spiel pro Zuweisung (Rennen, Rakete, Labyrinth, Kind wählt); Bestzeit pro Spiel; Preise: Pokal, Foto mit Rahmen, Urkunde mit Siegel` ergänzen.
   - Unter „Umsetzungsnotizen“ einen Absatz „Spielszenarien (siehe `docs/PLAN-2027-01-spielszenarien.md`)“
     mit den Stichpunkten: `assignment.scenario` / `run.scenario`, `trophy.meta`, `student_maze`,
     `student.alien_species`, Engine `addBonus`/`restartTaskClock`, Aktion `choose`, Redis-Schlüssel
     der Rennen unverändert.
   - „Später“: „weitere Szenarien“ ersetzen durch „weitere Szenarien (Registry in
     `domain/scenarios.ts`, Spielfläche als eigene Komponente)“.
3. Oben in **diesem** Plan „Stand: geplant“ durch „Stand: umgesetzt“ ersetzen und Abweichungen
   notieren.

**Abnahme Phase 9:** `npm run lint && npm run check && npm test && npm run test:e2e` grün.
**Commit:** `Games: end-to-end test and documentation`

---

## Schlussprüfung

- [ ] Rennen verhält sich wie vorher (Texte, Pokale, Bestzeit, Geisterauto, E2E `flow` grün).
- [ ] Zuweisen mit mehreren Spielen erzeugt eine Zuweisung pro Kind und Spiel.
- [ ] Kind sieht eine Karte pro Set und Spiel, mit Symbol vor dem Namen.
- [ ] „Kind wählt das Spiel“: eine Karte mit drei Spielknöpfen.
- [ ] Labyrinth bietet nur Normal und Fehlerfrei an, auch beim Bearbeiten der Zuweisung.
- [ ] Bestzeit jagen ist pro Spiel gesperrt, bis dort einmal „Fehlerfrei“ geschafft wurde.
- [ ] Rakete: 1. Start = neue Art; mit nur einem Set nie eine zweite neue Art.
- [ ] Rakete Gegen die Zeit zu langsam: kein Start, kein Foto.
- [ ] Vitrine Rakete: Album mit Umrissen, „x von y gesichtet“, Fotos pro Art.
- [ ] Lehrkraft kann 10 Arten freischalten, aber erst wenn alle gesichtet sind.
- [ ] Labyrinth: gleicher Seed bei Wiederholung, neue Welt beim nächsten Set; kommt eine Welt
      wieder, liegt der kurze Weg an mindestens 2 Abzweigungen anders; Avatar immer violett;
      Aufgabe erst am Hindernis; Abzweigung mit zwei Knöpfen; Mauer bei Fehlerfrei; Urkunde.
- [ ] Reizarmer Modus: keine Bewegung in Rakete und Labyrinth.
- [ ] Keine echten Personendaten in Tests oder Commits.

---

## Anhang A – Geprüfter Code (wörtlich übernehmen)

Alle Dateien in diesem Anhang wurden in einer Kopie des Projekts angelegt und geprüft:
`vitest` (235 Tests grün), `svelte-check` ohne Fehler und Warnungen, ESLint und Prettier sauber,
Darstellung im Browser angesehen.

### A.1 `src/lib/domain/scenarios.ts`

```ts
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
```

### A.2 `src/lib/domain/scenarios.test.ts`

```ts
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
```

### A.3 `src/lib/domain/aliens.ts`

```ts
/**
 * Aliens of the rocket game: 30 species (20 from the start, the teacher can unlock 10 more) and
 * the rule which alien the child sees after a successful launch.
 */
import { rng } from './random';

export const ALIEN_POSES = ['wave', 'cheer', 'clap', 'jump', 'backflip'] as const;
export type AlienPose = (typeof ALIEN_POSES)[number];

export const POSE_LABEL: Record<AlienPose, string> = {
	wave: 'winkt',
	cheer: 'jubelt',
	clap: 'klatscht',
	jump: 'hüpft',
	backflip: 'macht einen Salto'
};

export type AlienBody = 'round' | 'tall' | 'blob' | 'square' | 'pear';
export type AlienFeature = 'none' | 'spots' | 'horn' | 'ears' | 'stripes';

export interface AlienSpecies {
	id: string;
	name: string;
	body: AlienBody;
	eyes: 1 | 2 | 3;
	antennae: 0 | 1 | 2;
	feature: AlienFeature;
	color: string;
	dark: string;
}

const NAMES = [
	'Blubbo',
	'Zirpa',
	'Momo',
	'Kiko',
	'Fizzel',
	'Plonk',
	'Wubbi',
	'Tuli',
	'Gloop',
	'Nuki',
	'Rilla',
	'Snorri',
	'Pixa',
	'Lumo',
	'Zabbel',
	'Quabbel',
	'Tamtam',
	'Fluffo',
	'Jupsi',
	'Koko',
	'Brumm',
	'Wusel',
	'Pipsa',
	'Trudi',
	'Zuzu',
	'Bobbel',
	'Lilo',
	'Mumpf',
	'Schnuffi',
	'Glitzi'
] as const;

const BODIES: AlienBody[] = ['round', 'tall', 'blob', 'square', 'pear'];
const EYES: (1 | 2 | 3)[] = [2, 1, 3];
const ANTENNAE: (0 | 1 | 2)[] = [1, 2, 0];
const FEATURES: AlienFeature[] = ['none', 'spots', 'horn', 'ears', 'stripes'];
const COLORS: [string, string][] = [
	['#7ac943', '#4d8a24'],
	['#a879e0', '#6c45a8'],
	['#f39a3d', '#b8661a'],
	['#f07ab6', '#b24680'],
	['#3cc4b4', '#1f8579'],
	['#f2cf3a', '#b0901a'],
	['#5aa7f0', '#2f6fb0'],
	['#ec6a5c', '#a8392e'],
	['#b5d93b', '#7c9a1c'],
	['#c49a6c', '#86643f']
];

export const ALIENS: AlienSpecies[] = NAMES.map((name, i) => ({
	id: `a${String(i + 1).padStart(2, '0')}`,
	name,
	body: BODIES[i % 5],
	eyes: EYES[Math.floor(i / 5) % 3],
	antennae: ANTENNAE[(i + Math.floor(i / 3)) % 3],
	feature: FEATURES[(i * 3) % 5],
	color: COLORS[i % 10][0],
	dark: COLORS[i % 10][1]
}));

/** Species a child can find from the start. */
export const BASE_SPECIES = 20;
/** Species the teacher unlocks at once when the child has found all. */
export const UNLOCK_STEP = 10;
/** After this many species new ones come more rarely. */
export const EARLY_SPECIES = 10;
/** Successful launches until the next new species (this one included), chosen per child. */
export const GAP_EARLY = [2, 3, 4] as const; // on average every 3rd launch
export const GAP_LATE = [7, 8, 9, 10, 11] as const; // on average every 9th launch

export function alienById(id: string): AlienSpecies {
	return ALIENS.find((a) => a.id === id) ?? ALIENS[0];
}

/** FNV-1a, a small stable string hash. */
export function hashString(s: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/** Launches from the last new species up to the next one; `seen` = species found so far. */
export function gapFor(studentId: string, seen: number): number {
	const list = seen < EARLY_SPECIES ? GAP_EARLY : GAP_LATE;
	const r = rng(hashString(`${studentId}:${seen}`))();
	return list[Math.floor(r * list.length)];
}

export interface Sighting {
	species: string;
	pose: AlienPose;
	/** The child sees this species for the first time. */
	isNew: boolean;
	/** The set of the launch (null: the set was deleted). */
	setId: string | null;
}

/**
 * The alien of the next successful launch.
 * - The very first launch always shows a new species.
 * - Afterwards a new species comes after `gapFor` launches (on average 3, from 10 species on 9),
 *   but at most once per set: a set that already brought a new species never brings another.
 * - Otherwise one of the species seen so far comes, if possible not the same as last time, and
 *   if possible in a pose the child has no photo of yet.
 */
export function decideSighting(input: {
	studentId: string;
	/** Earlier sightings of the child, oldest first. */
	history: Sighting[];
	setId: string;
	/** Number of species the child can find (20, after unlocking 30). */
	available: number;
	random: () => number;
}): Omit<Sighting, 'setId'> {
	const { history, random } = input;
	const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
	const seen: string[] = [];
	for (const h of history) if (h.isNew && !seen.includes(h.species)) seen.push(h.species);
	const lastNew = history.map((h) => h.isNew).lastIndexOf(true);
	const sinceNew = lastNew < 0 ? history.length : history.length - 1 - lastNew;
	const limit = Math.min(input.available, ALIENS.length);
	const pool = ALIENS.slice(0, limit).filter((a) => !seen.includes(a.id));
	const setUsed = history.some((h) => h.isNew && h.setId === input.setId);
	const due = seen.length === 0 || sinceNew + 1 >= gapFor(input.studentId, seen.length);
	if (pool.length > 0 && !setUsed && due) {
		return { species: pick(pool).id, pose: pick(ALIEN_POSES), isNew: true };
	}
	const last = history.at(-1)?.species;
	const choices = seen.length > 1 ? seen.filter((s) => s !== last) : seen;
	const species = pick(choices);
	const posesSeen = new Set(history.filter((h) => h.species === species).map((h) => h.pose));
	const fresh = ALIEN_POSES.filter((p) => !posesSeen.has(p));
	const lastPose = history.filter((h) => h.species === species).at(-1)?.pose;
	const poses = fresh.length > 0 ? fresh : ALIEN_POSES.filter((p) => p !== lastPose);
	return { species, pose: pick(poses), isNew: false };
}
```

### A.4 `src/lib/domain/aliens.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { ALIENS, BASE_SPECIES, decideSighting, gapFor, type Sighting } from './aliens';
import { rng } from './random';

function simulate(
	studentId: string,
	launches: number,
	setFor: (i: number) => string,
	available = BASE_SPECIES
) {
	const history: Sighting[] = [];
	const random = rng(123);
	for (let i = 0; i < launches; i++) {
		const setId = setFor(i);
		history.push({
			...decideSighting({ studentId, history, setId, available, random }),
			setId
		});
	}
	return history;
}

describe('aliens', () => {
	it('30 different species with unique ids', () => {
		expect(ALIENS).toHaveLength(30);
		expect(new Set(ALIENS.map((a) => a.id)).size).toBe(30);
		expect(new Set(ALIENS.map((a) => `${a.color}|${a.body}|${a.eyes}`)).size).toBe(30);
	});

	it('the first launch brings a new species, then on average every 3rd, from 10 species on every 9th', () => {
		const early: number[] = [];
		const late: number[] = [];
		for (let k = 0; k < 100; k++) {
			const h = simulate(`kind${k}`, 200, (i) => `set${i}`);
			expect(h[0].isNew).toBe(true);
			const news = h.flatMap((x, i) => (x.isNew ? [i] : []));
			expect(news).toHaveLength(BASE_SPECIES);
			for (let j = 1; j < news.length; j++) (j < 10 ? early : late).push(news[j] - news[j - 1]);
		}
		const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
		expect(avg(early)).toBeGreaterThan(2.7);
		expect(avg(early)).toBeLessThan(3.3);
		expect(avg(late)).toBeGreaterThan(8.5);
		expect(avg(late)).toBeLessThan(9.5);
	});

	it('at most one new species per set', () => {
		expect(simulate('a', 40, () => 'nur-ein-set').filter((x) => x.isNew)).toHaveLength(1);
		expect(simulate('b', 40, (i) => (i % 2 ? 'x' : 'y')).filter((x) => x.isNew)).toHaveLength(2);
	});

	it('only the available species; after unlocking all 30', () => {
		const h = simulate('c', 300, (i) => `s${i}`);
		expect(new Set(h.map((x) => x.species)).size).toBe(BASE_SPECIES);
		expect(h.every((x) => ALIENS.findIndex((a) => a.id === x.species) < BASE_SPECIES)).toBe(true);
		const all = simulate('d', 400, (i) => `s${i}`, 30);
		expect(new Set(all.filter((x) => x.isNew).map((x) => x.species)).size).toBe(30);
	});

	it('without a new species: a known one, not the same as last time', () => {
		const h = simulate('e', 30, (i) => (i % 2 ? 'x' : 'y'));
		const second = h.findIndex((x, i) => i > 0 && x.isNew);
		expect(second).toBeGreaterThan(0);
		// from the second species on there is always another one to show
		for (let i = second + 1; i < h.length; i++) expect(h[i].species).not.toBe(h[i - 1].species);
	});

	it('the gap is fixed per child and number of species', () => {
		expect(gapFor('kind', 3)).toBe(gapFor('kind', 3));
		expect([2, 3, 4]).toContain(gapFor('kind', 3));
		expect([7, 8, 9, 10, 11]).toContain(gapFor('kind', 12));
	});
});
```

### A.5 `src/lib/domain/maze.ts`

```ts
/**
 * Labyrinth: a fixed sequence of corridors and three forks. Every way leads to the exit, there
 * are no dead ends. At each fork one branch has exactly one obstacle more than the other, so a
 * child that always takes the longer way solves at most 3 tasks more than the set has.
 *
 * Coordinates are grid units: x grows to the right, y = 0 is the middle line, branches run
 * above (y < 0) and below (y > 0).
 */
import { rng } from './random';

export const MAZE_WORLDS = [
	{
		id: 'forest',
		label: 'Zauberwald',
		floor: '#eef6df',
		wall: '#6aa354',
		edge: '#3f6e31',
		obstacle: 'log'
	},
	{
		id: 'ice',
		label: 'Eiswelt',
		floor: '#f2f8fc',
		wall: '#8ec3e2',
		edge: '#4f88ab',
		obstacle: 'ice'
	},
	{
		id: 'desert',
		label: 'Wüste',
		floor: '#fdf3da',
		wall: '#dcae66',
		edge: '#a3773a',
		obstacle: 'cactus'
	},
	{
		id: 'castle',
		label: 'Burg',
		floor: '#f0eeea',
		wall: '#9a9286',
		edge: '#5f584e',
		obstacle: 'gate'
	},
	{
		id: 'sea',
		label: 'Meeresgrund',
		floor: '#e3f5f2',
		wall: '#4b9ea8',
		edge: '#2b6970',
		obstacle: 'shell'
	}
] as const;

export type MazeObstacleKind = (typeof MAZE_WORLDS)[number]['obstacle'];

/** Colour of the avatar and of the way on a certificate; the same in every world. */
export const AVATAR_COLOR = '#7b4fc9';

/** Number of forks in every labyrinth (= at most this many extra tasks). */
export const MAZE_FORKS = 3;
/** A new labyrinth in a world puts the short way on the other side at this many forks or more. */
export const MIN_CHANGED_FORKS = 2;
/** Distance between two obstacles. */
const STEP = 2;
/** The avatar waits this far in front of an obstacle. */
const STAND = 0.9;

export interface Pt {
	x: number;
	y: number;
}

/** A straight horizontal part of a branch. */
export interface Run {
	y: number;
	from: number;
	to: number;
}

export interface Fork {
	index: number;
	/** Where the way splits and where both branches meet again (both on y = 0). */
	at: Pt;
	merge: Pt;
	/** The horizontal parts of the upper (0) and lower (1) branch, from left to right. */
	runs: [Run[], Run[]];
	/** The branch with fewer obstacles. */
	short: 0 | 1;
	/** Obstacles on the upper (0) and lower (1) branch. */
	obstacles: [Pt[], Pt[]];
}

export interface MazeLayout {
	seed: number;
	world: number;
	n: number;
	/** commons[i] lies in front of fork i; commons[MAZE_FORKS] after the last fork. */
	commons: Pt[][];
	forks: Fork[];
	/** Start of the exit corridor (repeated tasks get their obstacles there). */
	exitStart: Pt;
}

export type Branch = 0 | 1;

/**
 * Obstacles on the shortest way: per common part and per short branch. They add up to n. The
 * part after the last fork always has at least one obstacle, so the run cannot end before the
 * child has chosen at every fork.
 */
export function shortCounts(n: number): { commons: number[]; branches: number[] } {
	const total = Math.max(1, Math.floor(n));
	const perBranch = Math.floor(total / 8);
	const rest = total - MAZE_FORKS * perBranch;
	const parts = MAZE_FORKS + 1;
	// the remainder goes to the last part first, then from the front
	const order = [MAZE_FORKS, ...Array.from({ length: MAZE_FORKS }, (_, i) => i)];
	const commons = Array.from({ length: parts }, () => Math.floor(rest / parts));
	for (let k = 0; k < rest % parts; k++) commons[order[k]] += 1;
	return { commons, branches: Array.from({ length: MAZE_FORKS }, () => perBranch) };
}

function row(count: number, y: number, fromX: number): Pt[] {
	return Array.from({ length: count }, (_, i) => ({ x: fromX + STEP * (i + 1), y }));
}

/**
 * The horizontal parts of one branch from x to x + len. `side` is -1 (above) or 1 (below). A
 * straight branch has one part; a stepped one changes its depth halfway, always between two
 * obstacles (obstacles stand at even distances from x, the step at an odd one).
 */
function branchRuns(x: number, len: number, side: -1 | 1, r: () => number): Run[] {
	const deep = r() < 0.5 ? 2 : 3;
	const stepped = r() < 0.5 && len >= 2 * STEP;
	if (!stepped) return [{ y: side * deep, from: x, to: x + len }];
	const at = x + STEP * Math.floor(len / STEP / 2) + 1;
	const other = deep === 2 ? 3 : 2;
	return [
		{ y: side * deep, from: x, to: at },
		{ y: side * other, from: at, to: x + len }
	];
}

function placeOn(runs: Run[], count: number, x: number): Pt[] {
	return row(count, 0, x).map((p) => ({
		x: p.x,
		y: runs.find((run) => p.x > run.from && p.x < run.to)!.y
	}));
}

/** The labyrinth of a child with a set: the same seed and world give the same labyrinth. */
export function buildMaze(seed: number, world: number, n: number): MazeLayout {
	const r = rng(seed);
	const { commons: cc, branches } = shortCounts(n);
	const commons: Pt[][] = [];
	const forks: Fork[] = [];
	let x = 0;
	for (let i = 0; i <= MAZE_FORKS; i++) {
		commons.push(row(cc[i], 0, x));
		x += STEP * (cc[i] + 1);
		if (i === MAZE_FORKS) break;
		// always the same number of random draws per fork, so `short` depends on the seed only
		const short: Branch = r() < 0.5 ? 0 : 1;
		const counts: [number, number] =
			short === 0 ? [branches[i], branches[i] + 1] : [branches[i] + 1, branches[i]];
		const len = STEP * (Math.max(counts[0], counts[1]) + 1);
		const runs: [Run[], Run[]] = [branchRuns(x, len, -1, r), branchRuns(x, len, 1, r)];
		forks.push({
			index: i,
			at: { x, y: 0 },
			merge: { x: x + len, y: 0 },
			runs,
			short,
			obstacles: [placeOn(runs[0], counts[0], x), placeOn(runs[1], counts[1], x)]
		});
		x += len;
	}
	return {
		seed,
		world: world % MAZE_WORLDS.length,
		n: Math.max(1, Math.floor(n)),
		commons,
		forks,
		exitStart: { x, y: 0 }
	};
}

/** At each fork: which branch is the short one. Depends only on the seed. */
export function shortSides(seed: number): Branch[] {
	return buildMaze(seed, 0, 1).forks.map((f) => f.short);
}

/**
 * Seed for a new labyrinth: the short way lies on the other side at MIN_CHANGED_FORKS forks or
 * more than in `previous` (the last labyrinth of the child in the same world), so the child has
 * to find the way anew.
 */
export function newMazeSeed(previous: number | null, nextSeed: () => number): number {
	let seed = nextSeed();
	if (previous === null) return seed;
	const before = shortSides(previous);
	// every try succeeds with probability 1/2: 100 tries practically never fail
	for (let i = 0; i < 100; i++) {
		const now = shortSides(seed);
		if (now.filter((b, k) => b !== before[k]).length >= MIN_CHANGED_FORKS) return seed;
		seed = nextSeed();
	}
	return seed;
}

/** Extra tasks for taking this branch (0 for the short one, 1 for the long one). */
export function forkBonus(m: MazeLayout, fork: number, branch: Branch): number {
	const f = m.forks[fork];
	return f.obstacles[branch].length - f.obstacles[f.short].length;
}

export interface Walk {
	/** The way of the avatar from the start, as a polyline. */
	points: Pt[];
	/** stops[k]: index in `points` where the avatar waits in front of obstacle k. */
	stops: number[];
	/** The obstacles on the way, in walking order. */
	obstacles: Pt[];
	/** The fork where the child has to choose next; null when all forks are chosen. */
	openFork: number | null;
	/** Index in `points` of the end: the open fork, or the exit. */
	end: number;
}

function exitObstacles(m: MazeLayout, repeats: number): Pt[] {
	return row(Math.max(0, repeats), 0, m.exitStart.x);
}

/** The exit (behind the obstacles of repeated tasks). */
export function exitPoint(m: MazeLayout, repeats: number): Pt {
	return { x: m.exitStart.x + STEP * (Math.max(0, repeats) + 1), y: 0 };
}

/**
 * The way through the labyrinth for the choices made so far. It ends at the first fork without a
 * choice, or at the exit. `repeats`: obstacles for repeated tasks in the exit corridor.
 */
export function walk(m: MazeLayout, choices: Branch[], repeats: number): Walk {
	const points: Pt[] = [{ x: 0, y: 0 }];
	const stops: number[] = [];
	const obstacles: Pt[] = [];
	const pass = (list: Pt[]) => {
		for (const o of list) {
			points.push({ x: o.x - STAND, y: o.y });
			stops.push(points.length - 1);
			obstacles.push(o);
		}
	};
	for (let i = 0; i <= MAZE_FORKS; i++) {
		pass(m.commons[i]);
		if (i === MAZE_FORKS) break;
		const f = m.forks[i];
		points.push(f.at);
		const b = choices[i];
		if (b !== 0 && b !== 1)
			return { points, stops, obstacles, openFork: i, end: points.length - 1 };
		for (const run of f.runs[b]) {
			points.push({ x: run.from, y: run.y });
			pass(f.obstacles[b].filter((o) => o.x > run.from && o.x < run.to));
			points.push({ x: run.to, y: run.y });
		}
		points.push(f.merge);
	}
	pass(exitObstacles(m, repeats));
	points.push(exitPoint(m, repeats));
	return { points, stops, obstacles, openFork: null, end: points.length - 1 };
}

/** The corridor of one branch as a polyline, from the fork to where the branches meet. */
function branchLine(f: Fork, b: Branch): Pt[] {
	return [
		f.at,
		...f.runs[b].flatMap((run) => [
			{ x: run.from, y: run.y },
			{ x: run.to, y: run.y }
		]),
		f.merge
	];
}

/** All corridors to draw (polylines), including both branches of every fork. */
export function corridors(m: MazeLayout, repeats: number): Pt[][] {
	const lines: Pt[][] = [];
	let from: Pt = { x: -1, y: 0 };
	for (const f of m.forks) {
		lines.push([from, f.at]);
		lines.push(branchLine(f, 0), branchLine(f, 1));
		from = f.merge;
	}
	lines.push([from, exitPoint(m, repeats)]);
	return lines;
}

/** Every obstacle of the labyrinth (both branches of every fork and the exit corridor). */
export function allObstacles(m: MazeLayout, repeats: number): Pt[] {
	return [
		...m.commons.flat(),
		...m.forks.flatMap((f) => [...f.obstacles[0], ...f.obstacles[1]]),
		...exitObstacles(m, repeats)
	];
}

/** Choices of the shortest way (for the picture on a certificate when choices are missing). */
export function shortChoices(m: MazeLayout): Branch[] {
	return m.forks.map((f) => f.short);
}
```

### A.6 `src/lib/domain/maze.test.ts`

```ts
import { rng } from './random';
import { describe, expect, it } from 'vitest';
import {
	MAZE_FORKS,
	MIN_CHANGED_FORKS,
	allObstacles,
	buildMaze,
	corridors,
	forkBonus,
	newMazeSeed,
	shortChoices,
	shortSides,
	shortCounts,
	walk,
	type Branch
} from './maze';

const longChoices = (m: ReturnType<typeof buildMaze>): Branch[] =>
	m.forks.map((f) => (f.short === 0 ? 1 : 0));

describe('labyrinth', () => {
	it('the shortest way has exactly n obstacles, the longest n + 3, for every size', () => {
		for (let n = 1; n <= 60; n++) {
			const c = shortCounts(n);
			expect([...c.commons, ...c.branches].reduce((a, b) => a + b, 0)).toBe(n);
			expect(c.commons[MAZE_FORKS]).toBeGreaterThanOrEqual(1);
			for (const seed of [1, 2, 3, 99, 12345]) {
				const m = buildMaze(seed, 0, n);
				expect(walk(m, shortChoices(m), 0).obstacles).toHaveLength(n);
				expect(walk(m, longChoices(m), 0).obstacles).toHaveLength(n + 3);
				expect(longChoices(m).reduce<number>((s, b, i) => s + forkBonus(m, i, b), 0)).toBe(3);
			}
		}
	});

	it('the run cannot end before the last fork: obstacles follow it on every way', () => {
		const m = buildMaze(5, 0, 1);
		const before = walk(m, shortChoices(m).slice(0, 2), 0);
		expect(before.openFork).toBe(2);
		expect(before.obstacles.length).toBeLessThan(1);
	});

	it('the way stops at the first open fork and keeps its beginning when the child chooses', () => {
		const m = buildMaze(7, 0, 9);
		const open = walk(m, [], 0);
		expect(open.openFork).toBe(0);
		const next = walk(m, [1], 0);
		expect(next.openFork).toBe(1);
		expect(next.points.slice(0, open.points.length)).toEqual(open.points);
		const done = walk(m, [1, 0, 1], 2);
		expect(done.openFork).toBeNull();
		expect(done.end).toBe(done.points.length - 1);
		for (let i = 1; i < done.points.length; i++)
			expect(done.points[i].x).toBeGreaterThanOrEqual(done.points[i - 1].x);
	});

	it('repeated tasks get obstacles in front of the exit', () => {
		const m = buildMaze(3, 0, 4);
		const a = walk(m, shortChoices(m), 0);
		const b = walk(m, shortChoices(m), 2);
		expect(b.obstacles).toHaveLength(a.obstacles.length + 2);
		expect(b.points.at(-1)!.x).toBe(a.points.at(-1)!.x + 4);
	});

	it('every obstacle lies on a corridor; the same seed gives the same labyrinth', () => {
		const m = buildMaze(42, 3, 12);
		const lines = corridors(m, 1);
		for (const o of allObstacles(m, 1)) {
			const onLine = lines.some((l) =>
				l.some(
					(p, i) =>
						i > 0 &&
						p.y === o.y &&
						l[i - 1].y === o.y &&
						Math.min(p.x, l[i - 1].x) < o.x &&
						Math.max(p.x, l[i - 1].x) > o.x
				)
			);
			expect(onLine).toBe(true);
		}
		expect(buildMaze(42, 3, 12)).toEqual(m);
		expect(buildMaze(42, 8, 12).world).toBe(3);
	});

	it('branches have different shapes, obstacles never stand on a step', () => {
		const shapes = new Set<number>();
		for (let seed = 1; seed <= 40; seed++) {
			const m = buildMaze(seed, 0, 30);
			for (const f of m.forks)
				for (const b of [0, 1] as const) {
					shapes.add(f.runs[b].length);
					expect(f.runs[b][0].from).toBe(f.at.x);
					expect(f.runs[b].at(-1)!.to).toBe(f.merge.x);
					for (const o of f.obstacles[b])
						expect(f.runs[b].some((r) => r.y === o.y && o.x > r.from && o.x < r.to)).toBe(true);
				}
		}
		// straight and stepped branches both occur
		expect([...shapes].sort()).toEqual([1, 2]);
	});

	it('the short sides depend on the seed only, not on the number of tasks or the world', () => {
		for (const seed of [3, 77, 4242])
			for (const n of [1, 5, 20, 60])
				expect(buildMaze(seed, n, n).forks.map((f) => f.short)).toEqual(shortSides(seed));
	});

	it('a new labyrinth in a world changes the short way at two forks or more', () => {
		const next = rng(9);
		const seed = () => Math.floor(next() * 2 ** 31);
		expect(newMazeSeed(null, () => 5)).toBe(5);
		for (let i = 0; i < 200; i++) {
			const previous = seed();
			const fresh = newMazeSeed(previous, seed);
			const changed = shortSides(fresh).filter((b, k) => b !== shortSides(previous)[k]).length;
			expect(changed).toBeGreaterThanOrEqual(MIN_CHANGED_FORKS);
		}
	});
});
```

### A.7 `src/lib/domain/run/engine.maze.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import {
	addBonus,
	answer,
	createRun,
	pickTaskSettings,
	restartTaskClock,
	timeout,
	view,
	type RunState,
	type RunTaskDef
} from './engine';
import { DEFAULT_SETTINGS, type Settings } from '../settings';
import type { RunMode } from '../modes';
import { generateMultiplicationRow } from '../generators';
import { formatOf } from '../formats';

function setup(overrides: Partial<Settings> = {}, n = 3, mode?: RunMode) {
	const settings = { ...DEFAULT_SETTINGS, ...overrides };
	const tasks: RunTaskDef[] = generateMultiplicationRow({
		row: 5,
		from: 1,
		to: n
	}).map((d, i) => ({
		id: `t${i + 1}`,
		content: d.content,
		settings: pickTaskSettings(settings)
	}));
	return createRun({ tasks, settings, seed: 7, now: 0, mode });
}

const solve = (s: RunState, now: number) => {
	const { content } = s.tasks[s.current!.taskId];
	return answer(
		s,
		{
			key: view(s, now).current!.key,
			value: String(formatOf(content).expected(content)),
			ms: 100
		},
		now
	);
};

describe('labyrinth: extra tasks for a longer way', () => {
	it('addBonus lengthens the run without changing the stars', () => {
		const s = setup();
		addBonus(s, 2, 10);
		expect(view(s, 10)).toMatchObject({
			total: 5,
			uniqueTasks: 3,
			bonus: 2,
			done: 0
		});
		let n = 0;
		while (s.status === 'running') solve(s, 100 * ++n);
		expect(n).toBe(5);
		expect(view(s, 1000).result).toMatchObject({
			tasks: 3,
			firstTry: 3,
			stars: 3,
			done: 5
		});
	});

	it('addBonus does nothing for 0, after the end, and keeps repeats of mistakes working', () => {
		const s = setup({}, 2);
		addBonus(s, 0, 1);
		expect(s.total).toBe(2);
		answer(s, { key: view(s, 2).current!.key, value: '999', ms: 100 }, 2);
		solve(s, 3); // solved after a mistake: repeated once at the end
		expect(s.total).toBe(3);
		addBonus(s, 1, 4);
		expect(view(s, 4)).toMatchObject({ total: 4, bonus: 1 });
		while (s.status === 'running') solve(s, 10);
		addBonus(s, 3, 20);
		expect(s.total).toBe(4);
	});

	it('more extra tasks than tasks in the set: tasks come several times', () => {
		const s = setup({}, 1);
		addBonus(s, 3, 1);
		let n = 0;
		while (s.status === 'running') solve(s, 10 * ++n);
		expect(n).toBe(4);
	});

	it('restartTaskClock: the time for the task starts when it is shown', () => {
		const s = setup({ taskTimeLimit: 10 });
		restartTaskClock(s, 9_000);
		// 10 s after the start, but only 1 s after the task was shown: not yet a timeout
		const r = timeout(s, { key: view(s, 10_000).current!.key }, 10_000);
		expect(r.feedback.outcome).toBe('ignored');
		expect(view(s, 10_000).current!.shownElapsedMs).toBe(1_000);
	});
});
```

### A.8 `src/lib/components/game/ScenarioIcon.svelte`

```svelte
<script lang="ts">
	import RaceCar from '../race/RaceCar.svelte';
	import { scenarioLabel, type AssignScenario } from '#lib/domain/scenarios.ts';

	interface Props {
		scenario: AssignScenario;
		/** Width in px. */
		size?: number;
		/** Give the icon an accessible name (the name of the game). */
		label?: boolean;
	}

	let { scenario, size = 40, label = false }: Props = $props();
	const name = $derived(label ? scenarioLabel(scenario) : undefined);
</script>

{#if scenario === 'race'}
	<!-- the blue racer from the garage -->
	<RaceCar model="racer" color="blue" {size} label={name} />
{:else}
	<svg
		viewBox="0 0 40 40"
		width={size}
		height={size}
		role={name ? 'img' : undefined}
		aria-label={name}
		aria-hidden={name ? undefined : 'true'}
		class="sc-icon"
	>
		{#if scenario === 'rocket'}
			<path
				d="M20 3 C28 9 29 20 26 29 H14 C11 20 12 9 20 3 Z"
				fill="#e9edf2"
				stroke="#4a5568"
				stroke-width="2"
			/>
			<circle cx="20" cy="15" r="4" fill="#5aa7f0" stroke="#4a5568" stroke-width="1.5" />
			<path
				d="M14 22 L8 31 L14 29 Z M26 22 L32 31 L26 29 Z"
				fill="#ec6a5c"
				stroke="#4a5568"
				stroke-width="1.5"
			/>
			<path d="M16 30 L20 38 L24 30 Z" fill="#f2b705" />
		{:else if scenario === 'maze'}
			<rect x="3" y="3" width="34" height="34" rx="5" fill="#6aa354" />
			<path
				d="M8 20 H16 V10 H30 M16 20 V30 H30 V20 H22"
				fill="none"
				stroke="#eef6df"
				stroke-width="4"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<circle cx="8" cy="20" r="3.2" fill="#2f6fd6" />
		{:else}
			<!-- the child chooses: three small coloured tiles and a question mark -->
			<rect
				x="3"
				y="3"
				width="34"
				height="34"
				rx="8"
				fill="#fff3d6"
				stroke="#e0b84c"
				stroke-width="2"
			/>
			<text x="20" y="28" text-anchor="middle" font-size="22" font-weight="800" fill="#7a4d00"
				>?</text
			>
		{/if}
	</svg>
{/if}

<style>
	.sc-icon {
		display: inline-block;
		flex: none;
	}
</style>
```

### A.9 `src/lib/components/game/AwardBadge.svelte`

```svelte
<script lang="ts">
	import Trophy from '../Trophy.svelte';
	import Icon from '../Icon.svelte';
	import { SCENARIOS, type AwardKind, type GameScenario } from '#lib/domain/scenarios.ts';

	interface Props {
		scenario: GameScenario;
		/** null: the mode has no prize (race "Bestzeit jagen": stopwatch). */
		kind: AwardKind | null;
		/** Width in px; fills the container when omitted. */
		size?: number;
		label?: boolean;
	}

	let { scenario, kind, size, label = false }: Props = $props();

	const COLOR: Record<AwardKind, { main: string; dark: string }> = {
		bronze: { main: '#c27c43', dark: '#8d5528' },
		silver: { main: '#b4bcc6', dark: '#7d8792' },
		gold: { main: '#e8b218', dark: '#b07f08' },
		record: { main: '#5b8fd9', dark: '#2f5fa8' }
	};
	const name = $derived(label && kind ? SCENARIOS[scenario].texts.awardLabel(kind) : undefined);
</script>

{#if kind === null || (scenario === 'race' && kind === 'record')}
	<span class="stopwatch" style:width={size ? `${size}px` : undefined}
		><Icon name="stopwatch" size={size ?? 30} /></span
	>
{:else if scenario === 'race' && kind !== 'record'}
	<Trophy {kind} {size} {label} />
{:else}
	{@const c = COLOR[kind]}
	<svg
		viewBox="0 0 40 40"
		style:width={size ? `${size}px` : '100%'}
		role={name ? 'img' : undefined}
		aria-label={name}
		aria-hidden={name ? undefined : 'true'}
	>
		{#if scenario === 'rocket'}
			<!-- photo with a coloured frame -->
			<rect
				x="3"
				y="6"
				width="34"
				height="28"
				rx="3"
				fill={c.main}
				stroke={c.dark}
				stroke-width="2"
			/>
			<rect x="8" y="11" width="24" height="18" fill="#1f2a4d" />
			<circle cx="14" cy="16" r="1" fill="#fff" /><circle cx="27" cy="14" r="1" fill="#fff" />
			<ellipse cx="20" cy="31" rx="14" ry="6" fill="#7ac943" />
			<circle cx="20" cy="22" r="4" fill="#a879e0" />
			{#if kind === 'record'}<circle
					cx="33"
					cy="9"
					r="5"
					fill="#fff"
					stroke={c.dark}
					stroke-width="2"
				/>{/if}
		{:else}
			<!-- seal of a certificate -->
			<path
				d="M13 26 L9 38 L15 35 L18 39 L20 28 M27 26 L31 38 L25 35 L22 39 L20 28"
				fill={c.dark}
			/>
			<circle cx="20" cy="17" r="14" fill={c.main} stroke={c.dark} stroke-width="2.5" />
			<polygon
				points="20,8 22.6,14 29,14.4 24,18.5 25.7,25 20,21.4 14.3,25 16,18.5 11,14.4 17.4,14"
				fill="#fff"
				opacity="0.8"
			/>
		{/if}
	</svg>
{/if}

<style>
	.stopwatch {
		display: inline-flex;
		justify-content: center;
		color: #5b8fd9;
	}
</style>
```

### A.10 `src/lib/components/rocket/Alien.svelte`

```svelte
<script lang="ts">
	import { POSE_LABEL, alienById, type AlienPose } from '#lib/domain/aliens.ts';

	interface Props {
		species: string;
		pose?: AlienPose;
		/** Width in px; fills the container when omitted. */
		size?: number;
		/** Not seen yet: only the outline. */
		silhouette?: boolean;
		/** Move (wave, jump …); only after a launch and never in the calm mode. */
		animate?: boolean;
		/** Accessible name; decorative when omitted. */
		label?: string;
		/** Render as <g> inside another SVG (alien centred at 0,0, about 100 units high). */
		inline?: boolean;
	}

	let {
		species,
		pose = 'wave',
		size,
		silhouette = false,
		animate = false,
		label,
		inline = false
	}: Props = $props();

	const a = $derived(alienById(species));
	const fill = $derived(silhouette ? '#59616e' : a.color);
	const dark = $derived(silhouette ? '#59616e' : a.dark);
	/** Arm angles in degrees: 0 = hanging down, 180 = straight up, negative = in front of the body. */
	const ARMS: Record<AlienPose, [number, number]> = {
		wave: [25, 150],
		cheer: [150, 150],
		clap: [-50, -50],
		jump: [130, 130],
		backflip: [165, 165]
	};
	const arms = $derived(ARMS[pose]);
	const EYES: Record<1 | 2 | 3, [number, number, number][]> = {
		1: [[0, -10, 9]],
		2: [
			[-10, -10, 7],
			[10, -10, 7]
		],
		3: [
			[-14, -8, 5.5],
			[0, -17, 5.5],
			[14, -8, 5.5]
		]
	};
	const body = $derived.by(() => {
		if (pose === 'backflip') return 'translate(0 -10) rotate(-35)';
		if (pose === 'jump') return 'translate(0 -8)';
		return '';
	});
</script>

{#if inline}
	<g class="alien pose-{pose}" class:animate class:silhouette>{@render figure()}</g>
{:else}
	<svg
		viewBox="-50 -58 100 108"
		style:width={size ? `${size}px` : '100%'}
		class="alien pose-{pose}"
		class:animate
		class:silhouette
		role={label ? 'img' : undefined}
		aria-label={label
			? silhouette
				? 'Noch nicht entdeckt'
				: `${a.name} ${POSE_LABEL[pose]}`
			: undefined}
		aria-hidden={label ? undefined : 'true'}
	>
		{@render figure()}
	</svg>
{/if}

{#snippet figure()}
	<g class="whole"
		><g transform={body}>
			<!-- legs -->
			<rect x="-15" y="24" width="9" height="18" rx="4" fill={dark} />
			<rect x="6" y="24" width="9" height="18" rx="4" fill={dark} />
			<!-- antennae -->
			{#if a.antennae === 1}
				<path d="M0 -28 L0 -44" stroke={dark} stroke-width="3" />
				<circle cy="-46" r="4" fill={dark} />
			{:else if a.antennae === 2}
				<path d="M-9 -26 L-16 -42 M9 -26 L16 -42" stroke={dark} stroke-width="3" />
				<circle cx="-16" cy="-44" r="4" fill={dark} />
				<circle cx="16" cy="-44" r="4" fill={dark} />
			{/if}
			{#if a.feature === 'ears'}
				<ellipse cx="-27" cy="-14" rx="7" ry="11" fill={dark} />
				<ellipse cx="27" cy="-14" rx="7" ry="11" fill={dark} />
			{:else if a.feature === 'horn'}
				<path d="M-6 -27 L0 -40 L6 -27 Z" fill={dark} />
			{/if}
			<!-- body -->
			{#if a.body === 'round'}
				<ellipse rx="28" ry="30" {fill} />
			{:else if a.body === 'tall'}
				<rect x="-20" y="-34" width="40" height="66" rx="18" {fill} />
			{:else if a.body === 'blob'}
				<path
					d="M-30 20 C-34 -10 -20 -32 0 -32 C20 -32 34 -10 30 20 C26 34 -26 34 -30 20 Z"
					{fill}
				/>
			{:else if a.body === 'square'}
				<rect x="-27" y="-28" width="54" height="56" rx="10" {fill} />
			{:else}
				<path
					d="M0 -32 C14 -32 18 -16 16 -6 C30 4 30 32 0 32 C-30 32 -30 4 -16 -6 C-18 -16 -14 -32 0 -32 Z"
					{fill}
				/>
			{/if}
			<!-- arms (in front of the body, so that clapping hands are visible) -->
			<g transform="translate(-22 0) rotate({arms[0]})"
				><g class="arm left"
					><path d="M0 0 L0 22" stroke={dark} stroke-width="7" stroke-linecap="round" /><circle
						cy="24"
						r="5"
						{fill}
					/></g
				></g
			>
			<g transform="translate(22 0) rotate({-arms[1]})"
				><g class="arm right"
					><path d="M0 0 L0 22" stroke={dark} stroke-width="7" stroke-linecap="round" /><circle
						cy="24"
						r="5"
						{fill}
					/></g
				></g
			>
			{#if !silhouette}
				{#if a.feature === 'spots'}
					<g fill={dark} opacity="0.35">
						<circle cx="-14" cy="14" r="4" /><circle cx="12" cy="18" r="3" /><circle
							cx="16"
							cy="2"
							r="3.5"
						/>
					</g>
				{:else if a.feature === 'stripes'}
					<path
						d="M-22 10 H22 M-20 18 H20"
						stroke={dark}
						stroke-width="3"
						opacity="0.35"
						stroke-linecap="round"
					/>
				{/if}
				{#each EYES[a.eyes] as [x, y, r] (`${x}:${y}`)}
					<circle cx={x} cy={y} {r} fill="#fff" stroke={dark} stroke-width="1.5" />
					<circle cx={x + r * 0.2} cy={y + r * 0.15} r={r * 0.45} fill="#1d2330" />
				{/each}
				<path
					d="M-10 6 Q0 15 10 6"
					fill="none"
					stroke="#1d2330"
					stroke-width="3"
					stroke-linecap="round"
				/>
			{/if}
		</g></g
	>
{/snippet}

<style>
	.alien {
		display: block;
		overflow: visible;
	}
	.silhouette {
		opacity: 0.45;
	}
	.arm,
	.whole {
		transform-box: fill-box;
	}
	.arm {
		transform-origin: 50% 0%;
	}
	.whole {
		transform-origin: 50% 100%;
	}
	.animate.pose-wave .arm.right {
		animation: wave 0.6s ease-in-out infinite alternate;
	}
	.animate.pose-clap .arm {
		animation: clap 0.35s ease-in-out infinite alternate;
	}
	.animate.pose-cheer .whole,
	.animate.pose-jump .whole {
		animation: hop 0.5s ease-in-out infinite alternate;
	}
	.animate.pose-backflip .whole {
		transform-origin: 50% 50%;
		animation: flip 1.4s ease-in-out infinite;
	}
	@keyframes wave {
		to {
			transform: rotate(-35deg);
		}
	}
	@keyframes clap {
		to {
			transform: rotate(-20deg);
		}
	}
	@keyframes hop {
		to {
			transform: translateY(-10%);
		}
	}
	@keyframes flip {
		to {
			transform: rotate(-360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.animate .arm,
		.animate .whole {
			animation: none !important;
		}
	}
</style>
```

### A.11 `src/lib/components/rocket/AlienPhoto.svelte`

```svelte
<script lang="ts">
	import Alien from './Alien.svelte';
	import Icon from '../Icon.svelte';
	import { ALIEN_POSES, POSE_LABEL, alienById, type AlienPose } from '#lib/domain/aliens.ts';
	import type { AwardKind } from '#lib/domain/scenarios.ts';

	interface Props {
		species: string;
		pose: string;
		/** Frame: bronze, silver, gold or blue with a stopwatch (best time). */
		kind: AwardKind;
		/** Width in px; fills the container when omitted. */
		size?: number;
		animate?: boolean;
		label?: boolean;
	}

	let { species, pose, kind, size, animate = false, label = false }: Props = $props();
	const p = $derived<AlienPose>(
		ALIEN_POSES.includes(pose as AlienPose) ? (pose as AlienPose) : 'wave'
	);
	const name = $derived(label ? `Foto: ${alienById(species).name} ${POSE_LABEL[p]}` : undefined);
</script>

<figure
	class="photo frame-{kind}"
	style:width={size ? `${size}px` : undefined}
	role={name ? 'img' : undefined}
	aria-label={name}
>
	<div class="sky">
		<div class="planet" aria-hidden="true"></div>
		<div class="alien"><Alien {species} pose={p} {animate} /></div>
	</div>
	{#if kind === 'record'}<span class="watch" aria-hidden="true"
			><Icon name="stopwatch" size={18} /></span
		>{/if}
</figure>

<style>
	.photo {
		position: relative;
		margin: 0;
		aspect-ratio: 4 / 3;
		padding: 7%;
		border-radius: 6%;
		box-shadow: 0 3px 8px #0003;
	}
	.frame-bronze {
		background: linear-gradient(135deg, #e3a873, #8d5528);
	}
	.frame-silver {
		background: linear-gradient(135deg, #eef1f4, #7d8792);
	}
	.frame-gold {
		background: linear-gradient(135deg, #fbe27a, #b07f08);
	}
	.frame-record {
		background: linear-gradient(135deg, #a9c8f2, #2f5fa8);
	}
	.sky {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: 4%;
		background:
			radial-gradient(circle at 20% 25%, #fff 0 1px, transparent 2px),
			radial-gradient(circle at 75% 15%, #fff 0 1px, transparent 2px),
			radial-gradient(circle at 60% 40%, #fff 0 1px, transparent 2px), #1f2a4d;
	}
	.planet {
		position: absolute;
		left: -10%;
		right: -10%;
		bottom: -55%;
		height: 80%;
		border-radius: 50%;
		background: #6aa354;
	}
	.alien {
		position: absolute;
		left: 30%;
		width: 40%;
		bottom: 12%;
	}
	.watch {
		position: absolute;
		top: 2%;
		right: 2%;
		background: #fff;
		color: #2f5fa8;
		border-radius: 50%;
		padding: 2px;
		display: flex;
	}
</style>
```

### A.12 `src/lib/components/rocket/RocketStage.svelte`

```svelte
<script lang="ts">
	import Alien from './Alien.svelte';
	import { ALIEN_POSES, type AlienPose } from '#lib/domain/aliens.ts';
	import type { RunStatus } from '#lib/domain/run/engine.ts';

	interface Props {
		/** Own fuel 0–1 (already tweened by the caller). */
		fraction: number;
		/** Fuel of the ghost rocket ("Bestzeit jagen"), null = no ghost. */
		ghost?: number | null;
		/** "Gegen die Zeit": how far the cloud has come, 0–1; null = no cloud. */
		cloud?: number | null;
		status: RunStatus;
		/** The alien of this launch (only after a successful launch). */
		alien?: { species: string; pose: string } | null;
		calm?: boolean;
		/** Maximum height in percent of the screen height. */
		heightVh?: number;
	}

	let {
		fraction,
		ghost = null,
		cloud = null,
		status,
		alien = null,
		calm = false,
		heightVh = 42
	}: Props = $props();

	const uid = $props.id();
	const f = $derived(Math.min(1, Math.max(0, fraction)));
	const g = $derived(ghost === null ? null : Math.min(1, Math.max(0, ghost)));
	// the cloud moves in steps of a tenth, so it does not move all the time
	const cloudStep = $derived(cloud === null ? null : Math.min(1, Math.floor(cloud * 10) / 10));
	const cloudX = $derived(cloudStep === null ? 0 : 60 + 400 * cloudStep);
	const pose = $derived<AlienPose>(
		alien && ALIEN_POSES.includes(alien.pose as AlienPose) ? (alien.pose as AlienPose) : 'wave'
	);

	/** ground: tanking; liftoff: the rocket flies up; space: the planet with the alien. */
	let phase = $state<'ground' | 'liftoff' | 'space'>('ground');
	$effect(() => {
		if (status !== 'finished') {
			phase = 'ground';
			return;
		}
		if (calm) {
			phase = 'space';
			return;
		}
		phase = 'liftoff';
		const t = setTimeout(() => (phase = 'space'), 1800);
		return () => clearTimeout(t);
	});
</script>

<div class="stage-box" style:--stage-vh={heightVh}>
	<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet" class:calm aria-hidden="true">
		<defs>
			<clipPath id="tank-{uid}"><rect x="-22" y="250" width="44" height="200" rx="14" /></clipPath>
		</defs>
		{#if phase === 'space'}
			<rect width="1000" height="600" rx="30" fill="#1f2a4d" />
			{#if !calm}
				<g fill="#fff">
					{#each [[90, 80], [240, 160], [400, 60], [610, 130], [780, 70], [900, 190], [160, 300], [860, 330]] as [x, y] (`${x}:${y}`)}
						<circle cx={x} cy={y} r="3" />
					{/each}
				</g>
			{/if}
			<ellipse cx="500" cy="760" rx="640" ry="300" fill="#6aa354" />
			{#if alien}
				<g transform="translate(500 400) scale(1.7)">
					<Alien inline species={alien.species} {pose} animate={!calm} />
				</g>
			{/if}
			<g class="fly-by" class:still={calm}>
				<g transform="translate(0 110) rotate(90) scale(0.28)">{@render rocket(1, null)}</g>
			</g>
			{#if !calm}<rect class="flash" width="1000" height="600" fill="#fff" />{/if}
		{:else}
			<rect width="1000" height="600" rx="30" fill={calm ? '#e3e9ef' : '#bfe3fb'} />
			<rect y="520" width="1000" height="80" fill={calm ? '#cfd8c8' : '#8cc06b'} />
			<!-- fuel tank, it empties while the rocket fills up -->
			<rect
				x="120"
				y="400"
				width="160"
				height="110"
				rx="20"
				fill="#e9edf2"
				stroke="#4a5568"
				stroke-width="6"
			/>
			<rect x="140" y={420 + 70 * f} width="120" height={70 * (1 - f)} rx="8" fill="#f2b705" />
			<path d="M280 470 H445" stroke="#4a5568" stroke-width="12" fill="none" />
			{#if status === 'failed'}
				<!-- leak in the pipe -->
				<g fill="#f2b705">
					<path d="M360 478 q8 18 0 26 q-8 -8 0 -26 Z" />
					<path d="M380 478 q6 12 0 18 q-6 -6 0 -18 Z" />
					<ellipse cx="370" cy="522" rx="40" ry="7" />
				</g>
			{/if}
			<rect x="600" y="210" width="22" height="300" fill="#9aa3ad" />
			<path d="M600 260 H660 M600 330 H660 M600 400 H660" stroke="#9aa3ad" stroke-width="8" />
			<rect x="410" y="505" width="180" height="18" rx="4" fill="#6b7280" />
			{#if g !== null}
				<!-- the ghost rocket starts when it is full (CSS transform, so that Safari animates it) -->
				<g class="ghost" style:transform="translate(830px, {g >= 1 ? -700 : 150}px) scale(0.7)">
					{@render rocket(g, null)}
				</g>
			{/if}
			<g class="me" class:liftoff={phase === 'liftoff'} style:transform="translate(500px, 0px)">
				{@render rocket(f, `url(#tank-${uid})`)}
				{#if phase === 'liftoff'}
					<path d="M-34 472 Q0 600 34 472 Z" fill="#f2b705" />
					<path d="M-18 472 Q0 560 18 472 Z" fill="#ec6a5c" />
				{/if}
			</g>
			{#if cloudStep !== null}
				<g class="cloud" style:transform="translate({cloudX}px, 40px)">
					<g fill={calm ? '#9aa3ad' : '#7d8794'}>
						<circle cx="60" cy="70" r="45" />
						<circle cx="120" cy="50" r="58" />
						<circle cx="185" cy="75" r="42" />
						<rect x="30" y="70" width="190" height="45" rx="22" />
					</g>
					{#if status === 'timeUp'}
						<path
							d="M60 130 l-12 40 M110 130 l-12 40 M160 130 l-12 40 M200 130 l-12 40"
							stroke="#5aa7f0"
							stroke-width="7"
							stroke-linecap="round"
						/>
					{/if}
				</g>
			{/if}
		{/if}
	</svg>
</div>

{#snippet rocket(level: number, clip: string | null)}
	<path
		d="M0 140 C55 190 62 300 58 470 H-58 C-62 300 -55 190 0 140 Z"
		fill="#f4f6f9"
		stroke="#4a5568"
		stroke-width="6"
	/>
	<path
		d="M-58 400 L-110 490 L-58 470 Z M58 400 L110 490 L58 470 Z"
		fill="#ec6a5c"
		stroke="#4a5568"
		stroke-width="5"
	/>
	<circle cy="205" r="22" fill="#5aa7f0" stroke="#4a5568" stroke-width="5" />
	<rect
		x="-22"
		y="250"
		width="44"
		height="200"
		rx="14"
		fill="#e2e8f0"
		stroke="#4a5568"
		stroke-width="4"
	/>
	<rect
		x="-22"
		y={450 - 200 * level}
		width="44"
		height={200 * level}
		fill="#f2b705"
		clip-path={clip ?? undefined}
	/>
{/snippet}

<style>
	/* fixed 5:3 box, as in RaceTrack */
	.stage-box {
		--vh: 1vh;
		position: relative;
		width: min(100%, calc(var(--stage-vh, 42) * var(--vh) * 5 / 3));
		margin-inline: auto;
	}
	@supports (height: 1dvh) {
		.stage-box {
			--vh: 1dvh;
		}
	}
	.stage-box::before {
		content: '';
		display: block;
		padding-top: 60%;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.cloud {
		transition: transform 0.8s ease-in-out;
	}
	.ghost {
		opacity: 0.35;
		transition: transform 2s ease-in;
	}
	.liftoff {
		animation: liftoff 1.8s ease-in forwards;
	}
	@keyframes liftoff {
		from {
			transform: translate(500px, 0px);
		}
		to {
			transform: translate(500px, -700px);
		}
	}
	.fly-by {
		animation: fly 4s linear forwards;
	}
	.fly-by.still {
		animation: none;
		transform: translateX(780px);
	}
	@keyframes fly {
		from {
			transform: translateX(-150px);
		}
		to {
			transform: translateX(1150px);
		}
	}
	.flash {
		opacity: 0;
		animation: flash 0.5s ease-out 3s;
	}
	@keyframes flash {
		40% {
			opacity: 0.9;
		}
		to {
			opacity: 0;
		}
	}
	.calm .cloud,
	.calm .ghost {
		transition: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.cloud,
		.ghost {
			transition: none;
		}
		.liftoff,
		.fly-by,
		.flash {
			animation: none;
		}
	}
</style>
```

### A.13 `src/lib/components/maze/MazeStage.svelte`

```svelte
<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import {
		AVATAR_COLOR,
		MAZE_WORLDS,
		allObstacles,
		corridors,
		exitPoint,
		walk,
		type Branch,
		type MazeLayout,
		type Pt
	} from '#lib/domain/maze.ts';
	import type { RunStatus } from '#lib/domain/run/engine.ts';

	interface Props {
		layout: MazeLayout;
		choices: Branch[];
		/** Obstacles already passed (= tasks solved). */
		done: number;
		/** Obstacles in front of the exit for repeated tasks. */
		repeats: number;
		status: RunStatus;
		/** Colour of the avatar (hex); the same in every world by default. */
		color?: string;
		calm?: boolean;
		/** Maximum height in percent of the screen height. */
		heightVh?: number;
		/** Whole labyrinth without moving (certificate). */
		picture?: boolean;
		/** The avatar stands in front of the next obstacle (or at the fork / the exit). */
		onarrive?: () => void;
	}

	let {
		layout,
		choices,
		done,
		repeats,
		status,
		color = AVATAR_COLOR,
		calm = false,
		heightVh = 42,
		picture = false,
		onarrive
	}: Props = $props();

	const world = $derived(MAZE_WORLDS[layout.world] ?? MAZE_WORLDS[0]);
	const way = $derived(walk(layout, choices, repeats));
	const target = $derived(done < way.stops.length ? way.stops[done] : way.end);
	const waitingAtFork = $derived(way.openFork !== null && done >= way.stops.length);
	const exit = $derived(exitPoint(layout, repeats));
	const lines = $derived(corridors(layout, repeats));
	const passed = $derived(new Set(way.obstacles.slice(0, done).map((o) => `${o.x},${o.y}`)));
	const wall = $derived(status === 'failed' ? (way.obstacles[done] ?? null) : null);
	const obstacles = $derived(
		allObstacles(layout, repeats).filter(
			(o) => !passed.has(`${o.x},${o.y}`) && !(wall && wall.x === o.x && wall.y === o.y)
		)
	);

	// ---- avatar movement along the way ----
	let at = 0;
	let pos = $state<Pt>({ x: 0, y: 0 });
	let raf = 0;
	let first = true;

	function pointOn(path: Pt[], dist: number): Pt {
		for (let i = 1; i < path.length; i++) {
			const a = path[i - 1];
			const b = path[i];
			const len = Math.hypot(b.x - a.x, b.y - a.y);
			if (dist <= len || i === path.length - 1) {
				const t = len === 0 ? 1 : Math.min(1, dist / len);
				return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
			}
			dist -= len;
		}
		return path[path.length - 1];
	}

	function moveTo(t: number, points: Pt[]) {
		cancelAnimationFrame(raf);
		if (first || picture || calm || t <= at) {
			first = false;
			at = t;
			pos = points[t];
			onarrive?.();
			return;
		}
		const path = points.slice(at, t + 1);
		let total = 0;
		for (let i = 1; i < path.length; i++)
			total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
		const duration = Math.min(1600, Math.max(350, (total / 7) * 1000));
		const start = performance.now();
		const step = (now: number) => {
			const p = Math.min(1, (now - start) / duration);
			pos = pointOn(path, p * total);
			if (p < 1) raf = requestAnimationFrame(step);
			else {
				at = t;
				onarrive?.();
			}
		};
		raf = requestAnimationFrame(step);
	}

	$effect(() => {
		const t = target;
		const points = way.points;
		untrack(() => moveTo(t, points));
	});
	onDestroy(() => {
		if (typeof window !== 'undefined') cancelAnimationFrame(raf);
	});

	// ---- camera ----
	const view = $derived.by(() => {
		if (picture) {
			const w = exit.x + 4;
			return { x: -2, w };
		}
		let w = 16;
		let x = pos.x - 5;
		if (waitingAtFork && way.openFork !== null) {
			const f = layout.forks[way.openFork];
			w = Math.max(16, f.merge.x - f.at.x + 5);
			x = f.at.x - 2;
		}
		x = Math.max(-2, Math.min(x, exit.x + 2 - w));
		return { x, w };
	});
	const h = $derived((view.w * 9) / 16);
	const fork = $derived(waitingAtFork && way.openFork !== null ? layout.forks[way.openFork] : null);
</script>

<div class="stage-box" class:picture style:--stage-vh={heightVh}>
	<svg
		viewBox="{view.x} {-h / 2} {view.w} {h}"
		preserveAspectRatio="xMidYMid meet"
		aria-hidden="true"
	>
		<rect x={view.x - 1} y={-h / 2 - 1} width={view.w + 2} height={h + 2} fill={world.wall} />
		{#each lines as line, i (i)}
			<polyline
				points={line.map((p) => `${p.x},${p.y}`).join(' ')}
				fill="none"
				stroke={world.edge}
				stroke-width="1.5"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
		{/each}
		{#each lines as line, i (i)}
			<polyline
				points={line.map((p) => `${p.x},${p.y}`).join(' ')}
				fill="none"
				stroke={world.floor}
				stroke-width="1.2"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
		{/each}
		{#if picture}
			<polyline
				points={way.points.map((p) => `${p.x},${p.y}`).join(' ')}
				fill="none"
				stroke={color}
				stroke-width="0.25"
				stroke-dasharray="0.4 0.3"
				stroke-linejoin="round"
			/>
		{/if}
		<!-- exit -->
		<g transform="translate({exit.x + 0.4} 0)">
			<rect x="-0.35" y="-0.7" width="0.9" height="1.4" rx="0.2" fill="#2e9e5b" />
			<circle cx="0.35" cy="0" r="0.08" fill="#fff" />
		</g>
		{#each obstacles as o (`${o.x},${o.y}`)}
			<g transform="translate({o.x} {o.y})">{@render obstacle(world.obstacle)}</g>
		{/each}
		{#if wall}
			<g transform="translate({wall.x} {wall.y})">
				<rect
					x="-0.5"
					y="-0.6"
					width="1"
					height="1.2"
					fill="#a8392e"
					stroke="#6b2119"
					stroke-width="0.06"
				/>
				<path
					d="M-0.5 -0.2 H0.5 M-0.5 0.2 H0.5 M0 -0.6 V-0.2 M-0.25 -0.2 V0.2 M0.25 -0.2 V0.2 M0 0.2 V0.6"
					stroke="#6b2119"
					stroke-width="0.05"
				/>
			</g>
		{/if}
		{#if fork && !calm}
			<g fill="#2f6fd6" opacity="0.85">
				<path d="M{fork.at.x} {fork.runs[0][0].y + 0.6} l-0.35 0.5 h0.7 Z" />
				<path d="M{fork.at.x} {fork.runs[1][0].y - 0.6} l-0.35 -0.5 h0.7 Z" />
			</g>
		{/if}
		<!-- avatar -->
		<g transform="translate({pos.x} {pos.y})" class:cheer={status === 'finished' && !calm}>
			<ellipse cy="0.45" rx="0.32" ry="0.08" fill="#0003" />
			<rect x="-0.24" y="-0.2" width="0.48" height="0.62" rx="0.2" fill={color} />
			<circle cy="-0.42" r="0.26" fill="#f2d2b0" stroke="#7a5a3a" stroke-width="0.03" />
			<circle cx="-0.08" cy="-0.45" r="0.035" fill="#1d2330" />
			<circle cx="0.08" cy="-0.45" r="0.035" fill="#1d2330" />
		</g>
	</svg>
</div>

{#snippet obstacle(kind: (typeof MAZE_WORLDS)[number]['obstacle'])}
	{#if kind === 'log'}
		<rect x="-0.45" y="-0.28" width="0.9" height="0.56" rx="0.26" fill="#9b6b3d" />
		<circle cx="0.3" r="0.18" fill="#d9b07a" stroke="#9b6b3d" stroke-width="0.05" />
	{:else if kind === 'ice'}
		<rect
			x="-0.4"
			y="-0.4"
			width="0.8"
			height="0.8"
			rx="0.12"
			fill="#c9ecfa"
			stroke="#6fb0d3"
			stroke-width="0.07"
		/>
		<path d="M-0.2 -0.2 L0.05 0.05" stroke="#fff" stroke-width="0.08" stroke-linecap="round" />
	{:else if kind === 'cactus'}
		<path
			d="M-0.12 0.45 V-0.35 a0.12 0.12 0 0 1 0.24 0 V0.45 Z M-0.12 0.05 H-0.32 V-0.15 M0.12 -0.05 H0.32 V-0.25"
			fill="#3f9b4a"
			stroke="#2c6e34"
			stroke-width="0.08"
			stroke-linejoin="round"
		/>
	{:else if kind === 'gate'}
		<path d="M-0.42 0.42 V-0.05 A0.42 0.42 0 0 1 0.42 -0.05 V0.42 Z" fill="#7d7468" />
		<path
			d="M-0.2 0.42 V-0.2 M0 0.42 V-0.35 M0.2 0.42 V-0.2"
			stroke="#3b362f"
			stroke-width="0.06"
		/>
	{:else}
		<path d="M-0.42 0.3 Q0 -0.65 0.42 0.3 Z" fill="#f4a6b8" stroke="#c76a83" stroke-width="0.06" />
		<path
			d="M0 0.3 V-0.2 M-0.2 0.3 L-0.08 -0.15 M0.2 0.3 L0.08 -0.15"
			stroke="#c76a83"
			stroke-width="0.04"
		/>
	{/if}
{/snippet}

<style>
	/* fixed 16:9 box, as wide as the height limit allows */
	.stage-box {
		--vh: 1vh;
		position: relative;
		width: min(100%, calc(var(--stage-vh, 42) * var(--vh) * 16 / 9));
		margin-inline: auto;
		border-radius: var(--radius, 1rem);
		overflow: hidden;
	}
	.stage-box.picture {
		width: 100%;
	}
	@supports (height: 1dvh) {
		.stage-box {
			--vh: 1dvh;
		}
	}
	.stage-box::before {
		content: '';
		display: block;
		padding-top: 56.25%;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.cheer {
		animation: cheer 0.5s ease-in-out 4 alternate;
	}
	@keyframes cheer {
		to {
			translate: 0 -0.3px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.cheer {
			animation: none;
		}
	}
</style>
```

### A.14 `src/lib/components/maze/MazeCertificate.svelte`

```svelte
<script lang="ts">
	import MazeStage from './MazeStage.svelte';
	import AwardBadge from '../game/AwardBadge.svelte';
	import {
		AVATAR_COLOR,
		MAZE_WORLDS,
		buildMaze,
		shortChoices,
		type Branch
	} from '#lib/domain/maze.ts';
	import { SCENARIOS, type AwardKind } from '#lib/domain/scenarios.ts';

	interface Props {
		seed: number;
		world: number;
		n: number;
		/** The way the child took (missing forks: the short way). */
		choices?: Branch[];
		kind: AwardKind;
		/** Width in px; fills the container when omitted. */
		size?: number;
		/** Colour of the way on the picture (hex). */
		color?: string;
		label?: boolean;
	}

	let {
		seed,
		world,
		n,
		choices = [],
		kind,
		size,
		color = AVATAR_COLOR,
		label = false
	}: Props = $props();

	const layout = $derived(buildMaze(seed, world, n));
	const way = $derived(layout.forks.map((f, i) => choices[i] ?? shortChoices(layout)[i]));
	const name = $derived(label ? SCENARIOS.maze.texts.awardLabel(kind) : undefined);
</script>

<figure
	class="cert"
	style:width={size ? `${size}px` : undefined}
	role={name ? 'img' : undefined}
	aria-label={name}
>
	<p class="title" aria-hidden="true">Urkunde</p>
	<div class="pic">
		<MazeStage
			{layout}
			choices={way}
			done={Number.MAX_SAFE_INTEGER}
			repeats={0}
			status="finished"
			{color}
			calm
			picture
		/>
	</div>
	<p class="world" aria-hidden="true">{MAZE_WORLDS[layout.world].label}</p>
	<span class="seal"><AwardBadge scenario="maze" {kind} /></span>
</figure>

<style>
	.cert {
		position: relative;
		margin: 0;
		padding: 8% 7% 12%;
		background: #fffdf5;
		border: 3px double #b89868;
		border-radius: 6px;
		box-shadow: 0 3px 8px #0002;
		text-align: center;
	}
	.title {
		margin: 0 0 4%;
		font-weight: 800;
		letter-spacing: 0.08em;
		color: #6b4f2a;
	}
	.world {
		margin: 4% 0 0;
		font-size: 0.8em;
		color: #6b4f2a;
	}
	.pic {
		border-radius: 4px;
		overflow: hidden;
	}
	.seal {
		position: absolute;
		right: 4%;
		bottom: 3%;
		width: 26%;
	}
</style>
```

### A.15 `src/lib/components/ScenarioPicker.svelte`

```svelte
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
```
