# Shell-Labor

Lernapp für Linux-Shell-Skripte: acht aufeinander aufbauende Lerneinheiten mit visuellen Erklärungen und vielen praktischen Übungen. Terminal- und Skriptaufgaben laufen in einer simulierten Bash direkt im Browser und werden automatisch geprüft.

## Starten

```bash
npm install
npm run dev        # Entwicklungsserver, öffnet den Browser
npm run build      # Produktions-Build nach dist/ (statisch, beliebig hostbar)
npm test           # Shell-Tests und Prüfung aller Übungen
npm run typecheck
```

Der Fortschritt wird im `localStorage` des Browsers gespeichert.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `src/shell/` | Übungs-Shell: Bash-Interpreter mit virtuellem Dateisystem (`api.ts` ist der Vertrag) |
| `src/content/types.ts` | Schema für Lerneinheiten, Blöcke und Übungen |
| `src/content/units/` | Eine Datei pro Lerneinheit, automatisch geladen |
| `src/content/content.test.ts` | Führt jede Übung (Musterlösungen, erwartete Ausgaben) durch die Shell |
| `src/components/` | Visuelle Blöcke, Diagramme, Terminal, Editor, Übungstypen |
| `src/pages/` | Startseite, Lektionsansicht, freies Labor, Spickzettel |
| `docs/INHALTE-SCHREIBEN.md` | Leitfaden für neue Inhalte |

## Grenzen der Übungs-Shell

Die Shell bildet einen großen Teil von Bash und den gängigen Textwerkzeugen nach, ist aber keine echte Linux-Umgebung: kein Netzwerk, keine echten Prozesse, keine interaktiven Programme (Editoren, `less`, `top`), `read` liest nur aus Umleitungen oder Pipes. Für alles darüber hinaus: echtes Linux, WSL oder eine VM.
