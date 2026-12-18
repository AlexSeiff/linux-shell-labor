# Leitfaden: Lerneinheiten schreiben

Gilt für alle Dateien in `src/content/units/`. Das Schema steht in `src/content/types.ts` – es ist verbindlich.

## Datei

- Eine Datei pro Einheit: `src/content/units/uNN-kurzname.ts`, z. B. `u03-variablen.ts`.
- Inhalt: `import type { Unit } from '../types';` und `export const unit: Unit = { … };`
- Die Einheit wird automatisch über `import.meta.glob` geladen.
- IDs: Einheit `uNN`, Lektionen `uNN-lK`, Übungen `uNN-<thema>-<n>` (global eindeutig).

## Zielgruppe und Ton

- Einsteiger mit wenig Linux-Erfahrung. Deutsch, Du-Form, kurze Sätze, aktive Verben.
- Jeden Fachbegriff beim ersten Auftreten in einem Satz erklären.
- Keine Füllsätze („In dieser Lektion lernst du …“ höchstens einmal pro Einheit), keine Emojis im Fließtext (Icons in Karten/Flow sind ok).
- Typografisch korrekt: „…“ als Anführungszeichen, – als Gedankenstrich, z. B. mit schmalem Abstand ist nicht nötig.

## Visuell erklären

Jede Lektion erklärt ein Konzept zuerst **visuell**, dann mit Code, dann wird geübt. Nutze abwechslungsreich:

| Block | Wofür |
|---|---|
| `flow` | Abläufe in Schritten (3–6 Schritte, mit Icon) |
| `trace` | Schritt-für-Schritt-Ausführung mit Variablenstand – **ideal für Schleifen, Bedingungen, Funktionen** |
| `pipeline` | Daten, die durch eine Pipe fließen, mit Zwischenergebnis jeder Stufe |
| `anatomy` | Farbig markierte Bauteile eines Befehls oder Skripts |
| `compare` | Richtig/falsch oder Varianten nebeneinander |
| `diagram` | Vordefinierte Grafiken (siehe `DiagramName`) |
| `fsTree` | Verzeichnisbäume |
| `terminalDemo` | Abgespielte Terminal-Sitzung |
| `cards`, `table`, `callout` | Übersichten, Merksätze, Warnungen |
| `playground` | Freies Terminal zum Ausprobieren |

Pro Lektion mindestens zwei visuelle Blöcke (nicht nur `text`/`code`). Textblöcke kurz halten (max. ~4 Sätze).

## Übungen

- Pro Einheit **mindestens 18 Übungen**, davon **mindestens 8 praktische** (`terminal` oder `script`), Rest gemischt aus `quiz`, `multi`, `fill`, `order`, `predict`, `match`, `bug`.
- Übungen stehen direkt nach dem Konzept, das sie üben. Jede Lektion hat mindestens 2 Übungen.
- Die letzte Lektion jeder Einheit heißt „Praxis“ und besteht aus größeren praktischen Aufgaben.
- Jede Übung: verständlicher `prompt`, 1–3 `hints` (vom Wink zur fast fertigen Lösung), `explanation` mit dem *Warum*.
- Falsche Antwortoptionen müssen plausibel sein (typische Anfängerfehler), nicht albern.

### Korrektheit (wird automatisch getestet)

Ein Test führt jede Übung durch die Übungs-Shell (`src/shell`):

- `predict`: `expected` muss exakt der Ausgabe von echtem Bash entsprechen (inkl. Zeilenumbrüchen, `\n` am Ende wird ignoriert). Bei `options` muss `expected` exakt eine der Optionen sein.
- `terminal`: Die Befehle aus `solution` werden nacheinander ausgeführt; danach müssen alle `checks` erfüllt sein. Vorher (ohne Befehle) darf nicht schon alles erfüllt sein.
- `script`: `solution` muss alle `tests` bestehen; `starter` darf nicht alle bestehen. `requires`-Muster müssen auf `solution` passen.
- `fill`: Lücken `{{antwort|alternative}}`; die erste Alternative eingesetzt muss gültiger Code sein.
- `bug`: `bugLines` 1-basiert, Code ohne führende Leerzeile.
- `terminalDemo`, `pipeline` und `trace` werden ebenfalls geprüft: Demos laufen Befehl für Befehl mit `setup`, Traces mit `setup`, `args`, `stdin` und `name` (für `$0`), Pipelines mit `input` als Datei und stdin. Die Reihenfolge von stdout- und stderr-Zeilen darf wie im echten Terminal gemischt sein. Nur wirklich systemabhängige Ausgaben (Datum, Dateigrößen, `--help`-Texte) bekommen `illustrative: true`.
- Skripte für `script`-Übungen laufen wie `bash skript.sh args` (Kind-Prozess), `$0` ist `fileName` bzw. `skript.sh`.
- Pfade in `setup` relativ zu `/home/lernende`. Basis-Dateisystem enthält u. a. `/etc/passwd`, `/etc/hostname`, `/var/log/syslog`, `~/.bashrc`.

### Was die Übungs-Shell kann

Bash-Syntax: Quoting, Variablen, Arrays, Parameter-Expansion (`${v:-d}`, `${#v}`, `${v%.*}`, `${v//a/b}`, `${v^^}` …), `$( )`, `$(( ))`, `(( ))`, Globbing, Brace-Expansion, Umleitungen inkl. Here-Doc/Here-String, Pipes, `&&`/`||`/`!`, `if`/`case`/`for`/`while`/`until`, Funktionen mit `local`/`return`, `[[ ]]`/`test`/`[ ]`, `set -euo pipefail`, `set -x`, `trap … EXIT`.

Befehle: echo, printf, cd, pwd, ls, cat, mkdir, touch, rm, rmdir, cp, mv, chmod, grep, wc, sort, uniq, head, tail, cut, tr, sed (s///, p, d), awk (print-Felder, -F, NR, NF, /re/, Summen mit END), find (-name, -type, -maxdepth), tee, seq, date, sleep, read, export, readonly, unset, local, declare, let, basename, dirname, whoami, hostname, id, uname, env, which, type, history, source, eval, getopts, mapfile, xargs, rev, bash/sh, true/false.

**Nicht** verfügbar: Netzwerk, Paketverwaltung, sudo, echte Prozesse/Jobs, `man` (nur Hinweis), interaktive Programme (nano, vim, less, top). `read` liest nur aus stdin/Umleitungen, nicht von der Tastatur – Aufgaben mit Benutzereingabe daher als `script`-Übung mit `stdin` im Test. Im Terminal gibt es keinen Editor: Dateien entstehen mit `echo … > datei`, `printf` oder Here-Doc (`cat > datei <<'EOF'`).

Wenn die Ausgabe in echtem Bash von Systemdetails abhängt (Datum, PID, `ls -l`-Zeiten, `$RANDOM`), nicht in `predict` oder exakten `expectStdout` verwenden.
