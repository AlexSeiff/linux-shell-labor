# Didaktische Prüfung der Lerneinheiten

Projekt: `C:\dev\linux-lernapp` (Lernapp „Shell-Labor“, deutsch, Zielgruppe: Einsteiger ohne Linux-Erfahrung).
Lies zuerst `docs/INHALTE-SCHREIBEN.md` (Leitfaden) und `src/content/types.ts` (Schema).

## Reihenfolge der Einheiten (was vorher gelehrt wurde)

1. Kommandozeile: Terminal/Shell/Prompt, Befehl/Optionen/Argumente, Pfade, pwd/cd/ls, mkdir/touch/cp/mv/rm, cat/head/tail/wc, help/type
2. Erstes Skript: Datei per echo/Here-Doc anlegen, Shebang, Kommentare, chmod/Rechte, ./ vs bash vs source, PATH
3. Variablen & Quoting: Variablen, export, Quoting, $( ), $(( )), $0 $1 $# $@ $?, Parameter-Expansion
4. Exit-Codes & Bedingungen: $?, exit, && ||, if/elif/else, [[ ]], (( )), case
5. Schleifen: for, C-for, while/until, while read, break/continue, "$@"/shift, verschachtelt
6. Funktionen & Aufbau: Funktionen, local, return vs echo, Arrays, set -euo pipefail, usage/stderr/Exit-Codes, main
7. Ein-/Ausgabe & Textwerkzeuge: Datenströme, Umleitungen, Pipes, grep/sort/uniq/cut/wc/head/tail/tr/sed/awk/tee, Here-Doc/-String
8. Praxis & Debugging: set -x, typische Fehler, ShellCheck, Projekte (Backup, Log-Report, Aufräumen, Benutzer-Report, Dienst-Werkzeug), cron

## So prüfst du jede Lektion deiner Einheiten

Lies die Lektion **wie ein Einsteiger**, der nur die vorherigen Lektionen kennt. Prüfe:

1. **Vorwissen:** Wird ein Befehl, eine Option oder ein Begriff benutzt, bevor er erklärt wurde (in dieser oder einer früheren Einheit)? Dann kurz erklären oder durch Bekanntes ersetzen.
2. **Übungen blind lösen:** Löse jede Übung nur aus `prompt` (+ ggf. Setup/Code), ohne `solution`, `answer`, `expected` oder Tests anzusehen. Vergleiche dann. Ist der Prompt mehrdeutig? Fehlt eine nötige Angabe (Dateiname, genaues Ausgabeformat, Exit-Code)? Würde eine vernünftige andere Lösung an den Tests scheitern, obwohl sie korrekt ist? Dann Prompt präzisieren oder Tests/Checks lockern.
3. **Antwortoptionen:** Ist genau eine Option eindeutig richtig? Sind die falschen plausibel, aber eindeutig falsch? Verrät die Formulierung die Lösung?
4. **Tipps:** Führen die Tipps stufenweise zur Lösung, ohne beim ersten schon alles zu verraten? Stimmen sie mit der Musterlösung überein?
5. **Erklärungen (`explanation`):** Erklären sie das *Warum* korrekt?
6. **Fachliche Richtigkeit:** Stimmt jede Aussage für echtes GNU Bash 5 / Linux? Vorsicht bei Vereinfachungen, die später falsch wären.
7. **Schwierigkeit:** Steigt sie gleichmäßig? Gibt es einen Sprung, für den eine Zwischenübung fehlt?
8. **Sprache:** Deutsch, Du-Form, kurze klare Sätze, korrekte Rechtschreibung und Typografie („…“, –). Keine Füllsätze.

## Regeln für Änderungen

- Ändere **nur deine zugewiesenen Dateien** in `src/content/units/`. Andere Agenten bearbeiten parallel die übrigen Einheiten.
- Behebe eindeutige Probleme direkt. Größere Umbauten (neue Lektionen, Übungen ersetzen, Reihenfolge ändern) **nicht** durchführen, sondern im Bericht vorschlagen.
- Neue oder geänderte Übungen müssen die automatischen Prüfungen bestehen (siehe Leitfaden). IDs bestehender Übungen nicht ändern (daran hängt der gespeicherte Fortschritt).
- Am Ende muss grün sein: `npx vitest run src/content` und `npx tsc --noEmit` (im Projektordner, PowerShell).
- Nicht committen.

## Bericht (Antwort an den Auftraggeber)

Knapp, auf Deutsch, je Einheit:
- **Behoben:** Liste (Übungs-ID oder Lektion – was war das Problem – was geändert).
- **Vorschläge, nicht umgesetzt:** Liste mit Begründung, nach Wichtigkeit.
- **Gesamturteil:** 2–3 Sätze zur didaktischen Qualität und zum Schwierigkeitsverlauf.
