# Git- & Deployment-Workflow (Antonia)

- **Arbeitsbranch:** `dev` ist der Standard-Branch für alle neuen Features, Umbauten und Tests. Pushe Änderungen **immer** auf `dev`, niemals direkt auf `main`.
- **Staging-Umgebung:** Jeder Push auf `dev` wird automatisch über Coolify auf **`https://dev.antonia.kreuschvartmann.de`** deployed (isolierte PostgreSQL- und Redis-Instanz, keine echten Nutzerdaten).
- **Browser- & CI-Tests:** Für Browser-Tests, End-to-End-Checks und das Nachstellen von CI-Fehlern darfst du die Staging-URL `https://dev.antonia.kreuschvartmann.de` nutzen.
- **Produktion (`main`):** Der Branch `main` ist durch ein GitHub-Ruleset geschützt und wird ausschließlich manuell per Pull Request (`dev` → `main`) aktualisiert, sobald die Änderungen im Staging getestet und freigegeben wurden.
- **Eskalationsregel bei CI-Fehlern:** Maximal 2 automatische Reparaturversuche im aktuellen Executor-Modell. Schlägt der Test danach weiterhin fehl, nicht endlos weiterprobieren, sondern sauber zusammenfassen und zur Eskalation melden.
- **Staging-Tests & Login:** Du darfst https://dev.antonia.kreuschvartmann.de für Browser-Tests nutzen und dort mit den lokalen Zugangsdaten aus .env.test Testschüler anlegen und testen. Committe .env.test niemals in Git.
- **Autonomer Push-Flow:** Änderungen nach Abschluss der lokalen Prüfung selbstständig committen und auf dev pushen (git push origin dev).

## Staging & Browser-Verification (Antonia Dev)
- Zielumgebung: Staging-URL aus ENV lesen (kein Hardcoding von Credentials).
- Nach jedem `git push` auf den Dev-Branch:
  1. Nicht sofort Browser-Tests starten. Auf den Auto-Deploy über Coolify warten (Commit-SHA / Build-Status prüfen, bis der neue Release aktiv ist).
  2. Erst wenn der Deploy abgeschlossen ist, Browser-Tests gegen die Staging-URL ausführen (Rollen: Admin und Schüler aus ENV).
  3. Bei fehlgeschlagenem Deploy oder unklarem Stand abbrechen und den Deploy-Status melden, statt alte UI-Ergebnisse als Erfolg zu werten.

## Browser-Isolation & Testing
- Browser-Tests NIEMALS gegen das normale Benutzerprofil des Rechners ausführen.
- Immer ein isoliertes Profil / einen frischen, temporären Browser-Kontext (oder dediziertes Test-Profil ohne Extensions/Sync) verwenden.
- Keine Mitnahme von Cookies, Passwörtern, Autofill-Daten oder aktiven Sessions aus anderen Tabs/Apps.
- Admin- und Schüler-Tests in getrennten Sessions/Kontexten ausführen; nach Abschluss Session verwerfen bzw. abmelden.
- Zugangsdaten ausschließlich aus der ENV lesen und niemals in Logs, Screenshots oder Repo-Dateien schreiben.
