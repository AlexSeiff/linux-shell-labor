# Shell-Labor

Lernapp für Linux-Shell-Skripte: acht aufeinander aufbauende Lerneinheiten mit visuellen Erklärungen und vielen praktischen Übungen. Terminal- und Skriptaufgaben laufen in einer simulierten Bash direkt im Browser und werden automatisch geprüft.

**Online:** https://alexseiff.github.io/linux-shell-labor/

Läuft nach dem ersten Besuch auch offline und lässt sich als App installieren.

| Lernen mit Ablaufverfolgung | Skript-Übung mit automatischen Tests |
|---|---|
| ![Lektion mit Schritt-für-Schritt-Ablauf](docs/screenshots/ablauf.png) | ![Skript-Übung mit bestandenem Test](docs/screenshots/skript-uebung.png) |
| **Startseite** | **Freies Labor** |
| ![Startseite mit allen Lerneinheiten](docs/screenshots/start.png) | ![Labor mit Terminal und Editor](docs/screenshots/labor.png) |

## Starten

```bash
npm install
npm run dev        # Entwicklungsserver, öffnet den Browser
npm run build      # Typprüfung und Produktions-Build nach dist/ (statisch, beliebig hostbar)
npm test           # Tests der Übungs-Shell und Prüfung aller Übungen
npm run test:e2e   # UI-Tests mit Playwright (einmalig: npx playwright install chromium)
SCREENSHOTS=1 npx playwright test screenshots   # README-Bilder neu erzeugen
npm run typecheck
```

Fortschritt und Labor-Dateien werden im `localStorage` des Browsers gespeichert. Den Fortschritt kannst du auf der Startseite exportieren, importieren und zurücksetzen.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `src/shell/` | Übungs-Shell: Bash-Interpreter mit virtuellem Dateisystem (`api.ts` ist der Vertrag) |
| `src/shell/*.test.ts` | Tests der Shell: Syntax, Expansionen, Builtins, Dateibefehle, Textwerkzeuge |
| `src/content/types.ts` | Schema für Lerneinheiten, Blöcke und Übungen |
| `src/content/units/` | Eine Datei pro Lerneinheit, automatisch geladen |
| `src/content/content.test.ts` | Führt jede Übung und jede Beispielausgabe in Demos, Pipelines und Traces durch die Shell |
| `src/components/` | Visuelle Blöcke, Diagramme, Terminal, Editor, Übungstypen |
| `src/pages/` | Startseite, Lektionsansicht, freies Labor, Spickzettel |
| `docs/INHALTE-SCHREIBEN.md` | Leitfaden für neue Inhalte |
| `e2e/` | UI-Tests: jeder Übungstyp, Terminal, Labor, Fortschritt, alle Lektionen, Handy-Ansicht |


GitHub Actions: `ci.yml` prüft Typen, Tests, UI-Tests und Build bei jedem Push und Pull Request; `release-deploy.yml` veröffentlicht `main` auf GitHub Pages.

## Grenzen der Übungs-Shell

Die Shell bildet einen großen Teil von Bash und den gängigen Werkzeugen (grep, sed, awk, sort, cut, find …) nach, ist aber keine echte Linux-Umgebung:

- kein Netzwerk, keine echten Prozesse oder Jobs (`&` läuft im Vordergrund)
- keine interaktiven Programme (Editoren, `less`, `top`); `read` liest nur aus Umleitungen oder Pipes
- `sed` und `awk` sind Teilmengen (z. B. kein `getline`, kein `system()`)
- Sortierung und Meldungen wie mit `LC_ALL=C` (englische GNU-Texte)
- jedes Skript läuft als Bash, unabhängig vom Shebang

Für alles darüber hinaus: echtes Linux, WSL oder eine VM.

## Lizenz

Apache-2.0, siehe [LICENSE](LICENSE).

