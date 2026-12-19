# DONE

## Faktor 1,1 → 2

- `src/lib/domain/timing.ts`: TARGET_BUFFER = 2, Kommentare angepasst
- `src/lib/domain/timing.test.ts`: Erwartungswerte aktualisiert
- `tests/unit/services.test.ts`: Erwartungswerte aktualisiert
- `src/lib/components/ModePicker.svelte`: "+ 10 %" → "× 2"
- `README.md`: "mal 1,1" → "mal 2"

## Feste Tastaturposition

- `src/lib/components/race/RaceGame.svelte`:
  - State-Logik: `upperHeight`, `upperMin` für wachsende Mindesthöhe
  - Reset bei Drehung
  - Wrapper `.upper` und `.upper-inner` um alle Elemente über der Tastatur
  - CSS für `.panel`, `.upper-inner`, `.feedback` (min-height calc), `.lead` (min-height 3em)
  - Media-Queries für kleine Fenster (feedback und panel gap korrigiert)

## Tests

- Unit-Tests: 273/273 grün
- Lint und check: grün

## Push

- Commit `a8f826f`
- branch `main` aktualisiert
