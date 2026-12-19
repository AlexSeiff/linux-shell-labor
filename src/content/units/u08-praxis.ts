import type { Unit } from '../types';

/** Baut die kumulierte Ausgabe für trace-Schritte. */
const upTo = (lines: string[], n: number) => lines.slice(0, n).join('\n');

const XTRACE_1 = ['+ name=Welt', "+ gruss='Hallo Welt'", "+ echo 'Hallo Welt'", 'Hallo Welt'];
const XTRACE_2 = [
  '+ summe=0',
  '+ for n in 1 2 3',
  '+ summe=1',
  '+ for n in 1 2 3',
  '+ summe=3',
  '+ for n in 1 2 3',
  '+ summe=6',
  "+ echo 'Summe: 6'",
  'Summe: 6',
];

const PROJEKT = {
  'projekt/notizen.txt': 'Idee: Shell lernen\n',
  'projekt/plan.txt': '1. Grundlagen\n2. Skripte\n',
  'projekt/alt/entwurf.txt': 'alter Entwurf\n',
};

const SERVER_LOG = `2026-12-15 08:00:01 INFO web: Server gestartet
2026-12-15 08:00:05 INFO db: Verbindung aufgebaut
2026-12-15 08:01:12 WARN web: Langsame Antwort
2026-12-15 08:02:30 ERROR db: Abfrage fehlgeschlagen
2026-12-15 08:02:31 ERROR db: Verbindung verloren
2026-12-15 08:03:00 INFO auth: Anmeldung ok
2026-12-15 08:03:15 WARN auth: Falsches Passwort
2026-12-15 08:04:00 INFO web: Seite ausgeliefert
2026-12-15 08:05:00 ERROR db: Zeitueberschreitung
2026-12-15 08:06:00 INFO cron: Aufgabe erledigt
2026-12-15 08:07:00 WARN db: Speicher knapp
2026-12-15 08:08:00 ERROR web: Interner Fehler
`;

const MINI_LOG = `2026-12-16 09:00:00 INFO mail: Postfach geprueft
2026-12-16 09:01:00 INFO mail: Nachricht versendet
2026-12-16 09:02:00 INFO dns: Anfrage beantwortet
2026-12-16 09:03:00 ERROR mail: Server nicht erreichbar
2026-12-16 09:04:00 INFO ftp: Datei hochgeladen
2026-12-16 09:05:00 INFO dns: Anfrage beantwortet
2026-12-16 09:06:00 INFO mail: Nachricht versendet
`;

const AUFRAEUMEN = {
  'projekt/a.tmp': 'temp\n',
  'projekt/b.txt': 'behalten\n',
  'projekt/notizen.txt': 'wichtig\n',
  'projekt/cache/c.tmp': 'temp\n',
  'projekt/cache/d.log': 'log\n',
};

const BENUTZER = `root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
backup:x:34:34:backup:/var/backups:/usr/sbin/nologin
lena:x:1000:1000:Lena Berg:/home/lena:/bin/bash
tom:x:1001:1001:Tom Kraus:/home/tom:/bin/zsh
sam:x:1002:1002:Sam Yilmaz:/home/sam:/bin/bash
mia:x:1003:1003:Mia Roth:/home/mia:/bin/bash
`;

const BENUTZER_KLEIN = `root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
lena:x:1000:1000:Lena Berg:/home/lena:/bin/bash
`;

// ── Lösungen, die als Starter der nächsten Stufe dienen ──────────────

const BACKUP_1 = `#!/bin/bash
set -euo pipefail

quelle="\${1:-}"
ziel="\${2:-}"

if [[ -z "$quelle" || -z "$ziel" ]]; then
  echo "Verwendung: backup.sh QUELLE ZIEL" >&2
  exit 2
fi
if [[ ! -d "$quelle" ]]; then
  echo "Fehler: $quelle ist kein Ordner" >&2
  exit 1
fi

echo "Sichere $quelle nach $ziel"
`;

const BACKUP_2 = `#!/bin/bash
set -euo pipefail

quelle="\${1:-}"
ziel="\${2:-}"

if [[ -z "$quelle" || -z "$ziel" ]]; then
  echo "Verwendung: backup.sh QUELLE ZIEL" >&2
  exit 2
fi
if [[ ! -d "$quelle" ]]; then
  echo "Fehler: $quelle ist kein Ordner" >&2
  exit 1
fi

echo "Sichere $quelle nach $ziel"
mkdir -p "$ziel"
anzahl=0
for datei in "$quelle"/*; do
  [[ -f "$datei" ]] || continue
  cp "$datei" "$ziel/"
  echo "kopiert: $(basename "$datei")"
  anzahl=$((anzahl + 1))
done
echo "$anzahl Dateien gesichert"
`;

const BACKUP_3 = `#!/bin/bash
set -euo pipefail

quelle="\${1:-}"
ziel="\${2:-}"
stempel="\${3:-$(date +%F)}"

if [[ -z "$quelle" || -z "$ziel" ]]; then
  echo "Verwendung: backup.sh QUELLE ZIEL [DATUM]" >&2
  exit 2
fi
if [[ ! -d "$quelle" ]]; then
  echo "Fehler: $quelle ist kein Ordner" >&2
  exit 1
fi

echo "Sichere $quelle nach $ziel"
mkdir -p "$ziel"
anzahl=0
for datei in "$quelle"/*; do
  [[ -f "$datei" ]] || continue
  name="$(basename "$datei")"
  neu="\${name%.*}_$stempel.\${name##*.}"
  cp "$datei" "$ziel/$neu"
  echo "kopiert: $name -> $neu"
  anzahl=$((anzahl + 1))
done
echo "$anzahl Dateien gesichert"
`;

const AUFR_1 = `#!/bin/bash
set -euo pipefail

ordner="\${1:-.}"

find "$ordner" -type f -name '*.tmp' | sort | while read -r datei; do
  echo "Würde löschen: $datei"
done
`;

const AUFR_2 = `#!/bin/bash
set -euo pipefail

modus="trocken"
case "\${1:-}" in
  --loeschen) modus="loeschen"; shift ;;
  --hilfe) echo "Verwendung: aufraeumen.sh [--loeschen] ORDNER"; exit 0 ;;
  -*) echo "Unbekannte Option: $1" >&2; exit 2 ;;
esac
ordner="\${1:-.}"

find "$ordner" -type f -name '*.tmp' | sort | while read -r datei; do
  if [[ "$modus" == "loeschen" ]]; then
    rm -- "$datei"
    echo "Gelöscht: $datei"
  else
    echo "Würde löschen: $datei"
  fi
done
`;

const AUFR_3 = `#!/bin/bash
set -euo pipefail

modus="trocken"
case "\${1:-}" in
  --loeschen) modus="loeschen"; shift ;;
  --hilfe) echo "Verwendung: aufraeumen.sh [--loeschen] ORDNER"; exit 0 ;;
  -*) echo "Unbekannte Option: $1" >&2; exit 2 ;;
esac
ordner="\${1:-.}"

if [[ ! -d "$ordner" ]]; then
  echo "Fehler: Ordner $ordner fehlt" >&2
  exit 1
fi

anzahl=$(find "$ordner" -type f -name '*.tmp' | wc -l)

find "$ordner" -type f -name '*.tmp' | sort | while read -r datei; do
  if [[ "$modus" == "loeschen" ]]; then
    rm -- "$datei"
    echo "Gelöscht: $datei"
  else
    echo "Würde löschen: $datei"
  fi
done
echo "Summe: $anzahl Datei(en)"
`;

const DIENST_1 = `#!/bin/bash
set -euo pipefail

statusdatei="dienst.status"

case "\${1:-}" in
  start)
    echo "laeuft" > "$statusdatei"
    echo "Dienst gestartet"
    ;;
  stop)
    rm -f "$statusdatei"
    echo "Dienst gestoppt"
    ;;
  status)
    if [[ -f "$statusdatei" ]]; then
      echo "Dienst läuft"
    else
      echo "Dienst ist gestoppt"
      exit 3
    fi
    ;;
  *)
    echo "Verwendung: dienst.sh {start|stop|status}" >&2
    exit 2
    ;;
esac
`;

const DIENST_2_START = `#!/bin/bash
set -euo pipefail

name="dienst"
ausfuehrlich=0

# Hier Optionen -v und -n NAME mit getopts auswerten

statusdatei="$name.status"

case "\${1:-}" in
  start)
    echo "laeuft" > "$statusdatei"
    echo "Dienst $name gestartet"
    ;;
  stop)
    rm -f "$statusdatei"
    echo "Dienst $name gestoppt"
    ;;
  status)
    if [[ -f "$statusdatei" ]]; then
      echo "Dienst $name läuft"
    else
      echo "Dienst $name ist gestoppt"
      exit 3
    fi
    ;;
  *)
    echo "Verwendung: dienst.sh [-v] [-n NAME] {start|stop|status}" >&2
    exit 2
    ;;
esac
`;

const DIENST_2 = `#!/bin/bash
set -euo pipefail

name="dienst"
ausfuehrlich=0

while getopts "vn:" opt; do
  case "$opt" in
    v) ausfuehrlich=1 ;;
    n) name="$OPTARG" ;;
    *) echo "Verwendung: dienst.sh [-v] [-n NAME] {start|stop|status}" >&2; exit 2 ;;
  esac
done
shift $((OPTIND - 1))

statusdatei="$name.status"
if (( ausfuehrlich )); then
  echo "[info] Statusdatei: $statusdatei"
fi

case "\${1:-}" in
  start)
    echo "laeuft" > "$statusdatei"
    echo "Dienst $name gestartet"
    ;;
  stop)
    rm -f "$statusdatei"
    echo "Dienst $name gestoppt"
    ;;
  status)
    if [[ -f "$statusdatei" ]]; then
      echo "Dienst $name läuft"
    else
      echo "Dienst $name ist gestoppt"
      exit 3
    fi
    ;;
  *)
    echo "Verwendung: dienst.sh [-v] [-n NAME] {start|stop|status}" >&2
    exit 2
    ;;
esac
`;

export const unit: Unit = {
  id: 'u08',
  number: 8,
  title: 'Praxisprojekte & Debugging',
  subtitle: 'Fehler finden, sauber schreiben und fünf echte Werkzeuge Schritt für Schritt bauen.',
  icon: '🛠️',
  color: 'gray',
  minutes: 120,
  lessons: [
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l1',
      title: 'Fehlersuche mit set -x',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '📖', title: 'Meldung lesen', text: 'Welche Zeile? Welcher Befehl?' },
            { icon: '🧪', title: 'bash -n', text: 'Syntax prüfen, ohne auszuführen' },
            { icon: '🔍', title: 'bash -x', text: 'jeden Befehl mitverfolgen' },
            { icon: '🎯', title: 'eingrenzen', text: 'Variablen gezielt ausgeben' },
            { icon: '✅', title: 'beheben', text: 'ändern und erneut testen' },
          ],
        },
        {
          type: 'text',
          md: 'Mit `set -x` schaltest du den **Trace-Modus** ein: Die Shell schreibt jeden Befehl auf stderr, **nachdem** sie Variablen ersetzt hat und **bevor** sie ihn ausführt. Jede Trace-Zeile beginnt mit `+`. So siehst du, was wirklich ausgeführt wird – nicht, was du gemeint hast.',
        },
        {
          type: 'trace',
          title: 'set -x zeigt die ersetzten Werte',
          code: '#!/bin/bash\nset -x\nname="Welt"\ngruss="Hallo $name"\necho "$gruss"',
          steps: [
            { line: 2, note: 'Ab hier protokolliert die Shell jeden Befehl.', out: '' },
            { line: 3, note: 'Die Zuweisung erscheint mit `+` davor.', vars: { name: 'Welt' }, out: upTo(XTRACE_1, 1) },
            { line: 4, note: 'Wert mit Leerzeichen – der Trace setzt ihn in einfache Anführungszeichen.', vars: { name: 'Welt', gruss: 'Hallo Welt' }, out: upTo(XTRACE_1, 2) },
            { line: 5, note: 'Erst die Trace-Zeile, dann die echte Ausgabe.', vars: { name: 'Welt', gruss: 'Hallo Welt' }, out: upTo(XTRACE_1, 4) },
          ],
        },
        {
          type: 'trace',
          title: 'Eine Schleife im Trace',
          code: '#!/bin/bash\nset -x\nsumme=0\nfor n in 1 2 3; do\n  summe=$((summe + n))\ndone\necho "Summe: $summe"',
          steps: [
            { line: 3, note: 'Startwert', vars: { summe: '0' }, out: upTo(XTRACE_2, 1) },
            { line: 4, note: 'Jeder Durchlauf zeigt den Schleifenkopf.', vars: { summe: '0', n: '1' }, out: upTo(XTRACE_2, 2) },
            { line: 5, note: 'Der Trace zeigt das **Ergebnis** der Rechnung, nicht die Formel.', vars: { summe: '1', n: '1' }, out: upTo(XTRACE_2, 3) },
            { line: 4, note: 'zweiter Durchlauf', vars: { summe: '1', n: '2' }, out: upTo(XTRACE_2, 4) },
            { line: 5, note: '1 + 2', vars: { summe: '3', n: '2' }, out: upTo(XTRACE_2, 5) },
            { line: 4, note: 'dritter Durchlauf', vars: { summe: '3', n: '3' }, out: upTo(XTRACE_2, 6) },
            { line: 5, note: '3 + 3', vars: { summe: '6', n: '3' }, out: upTo(XTRACE_2, 7) },
            { line: 7, note: 'Ausgabe', vars: { summe: '6', n: '3' }, out: upTo(XTRACE_2, 9) },
          ],
        },
        {
          type: 'table',
          head: ['Werkzeug', 'Wirkung'],
          rows: [
            ['`bash -n skript.sh`', 'nur Syntax prüfen, nichts ausführen'],
            ['`bash -x skript.sh`', 'ganzes Skript mit Trace ausführen, ohne es zu ändern'],
            ['`set -x` … `set +x`', 'Trace nur für einen Abschnitt ein- und ausschalten'],
            ['`echo "DEBUG: x=$x" >&2`', 'gezielt einen Wert ausgeben – auf stderr, damit die normale Ausgabe sauber bleibt'],
          ],
        },
        {
          type: 'terminalDemo',
          title: 'bash -x ohne das Skript zu ändern',
          steps: [
            { cmd: "printf 'a=2\\nb=3\\necho $((a * b))\\n' > rechne.sh" },
            { cmd: 'bash rechne.sh', out: '6' },
            { cmd: 'bash -x rechne.sh', out: '+ a=2\n+ b=3\n+ echo 6\n6' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-debug-1',
            kind: 'quiz',
            title: 'Was zeigt der Trace?',
            prompt: 'Ein Skript mit `set -x` führt `datei="mein bericht.txt"` aus. Welche Zeile erscheint auf stderr?',
            options: ["+ datei='mein bericht.txt'", '+ datei="mein bericht.txt"', 'datei=mein bericht.txt', '+ datei=mein bericht.txt'],
            answer: 0,
            hints: ['Trace-Zeilen beginnen immer mit `+`.', 'Werte mit Leerzeichen setzt der Trace in einfache Anführungszeichen.'],
            explanation: 'Bash schreibt den Befehl so, dass man ihn wieder eintippen könnte. Werte mit Leerzeichen bekommen deshalb einfache Anführungszeichen – egal, welche du im Skript benutzt hast.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-debug-2',
            kind: 'terminal',
            title: 'Rechnung nachverfolgen',
            prompt: 'Im Ordner liegt `rabatt.sh`. Führe es mit Trace aus, **ohne** die Datei zu ändern, und sieh dir an, welcher Endpreis berechnet wird.',
            setup: {
              files: {
                'rabatt.sh': '#!/bin/bash\npreis=80\nrabatt=15\nendpreis=$((preis - preis * rabatt / 100))\necho "Endpreis: $endpreis"\n',
              },
            },
            hints: ['Die Option `-x` gibt es auch direkt beim Aufruf von `bash`.', '`bash -x rabatt.sh`'],
            solution: ['bash -x rabatt.sh'],
            checks: [
              { label: 'Mit bash -x ausgeführt', type: 'commandUsed', pattern: 'bash\\s+-x\\s+(\\./)?rabatt\\.sh' },
              { label: 'Endpreis ausgegeben', type: 'outputContains', text: 'Endpreis: 68' },
            ],
            explanation: 'Im Trace steht `+ endpreis=68`: 80 · 15 / 100 = 12, 80 − 12 = 68. `bash -x` ist der schnellste Weg, ein fremdes Skript zu verstehen, weil du nichts daran ändern musst.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-debug-3',
            kind: 'script',
            title: 'Trace nur für einen Abschnitt',
            fileName: 'summe.sh',
            prompt: 'Das Skript addiert seine zwei Argumente. Schalte den Trace **nur für die Rechenzeile** ein: davor `set -x`, danach `set +x`. Die normale Ausgabe bleibt `Summe: …`.',
            starter: '#!/bin/bash\na="$1"\nb="$2"\nsumme=$((a + b))\necho "Summe: $summe"\n',
            solution: '#!/bin/bash\na="$1"\nb="$2"\nset -x\nsumme=$((a + b))\nset +x\necho "Summe: $summe"\n',
            tests: [
              { name: '2 + 3', args: ['2', '3'], expectStdout: 'Summe: 5', expectStderrContains: ['+ summe=5'] },
              { name: '10 + 32', args: ['10', '32'], expectStdout: 'Summe: 42', expectStderrContains: ['+ summe=42'] },
            ],
            requires: [
              { pattern: 'set -x', message: 'Schalte den Trace mit set -x ein.' },
              { pattern: 'set \\+x', message: 'Schalte den Trace mit set +x wieder aus.' },
            ],
            hints: ['Zwei neue Zeilen: eine direkt vor, eine direkt nach `summe=…`.'],
            explanation: 'In langen Skripten wäre ein Trace über alles unübersichtlich. Mit `set -x` … `set +x` beobachtest du nur die verdächtige Stelle. Der Trace geht auf stderr, deshalb bleibt stdout unverändert.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l2',
      title: 'Typische Fehler erkennen',
      blocks: [
        {
          type: 'table',
          head: ['Fehlermeldung', 'Typische Ursache'],
          rows: [
            ['`name: command not found`', 'Leerzeichen um `=`: `name = "x"` ruft den Befehl `name` auf'],
            ['`0=5: command not found`', '`$` beim Zuweisen: `$zaehler=5` setzt erst den Wert ein'],
            ['`[20: command not found`', 'kein Leerzeichen nach `[` – `[` ist ein Befehl'],
            ['`syntax error: unexpected end of file`', '`fi`, `done`, `esac` oder ein Anführungszeichen fehlt'],
            ['`integer expression expected` (ab Bash 5.3: `integer expected`)', '`-eq`, `-lt` … mit Text statt Zahl'],
            ['`binary operator expected` / `too many arguments`', 'Variable ohne Anführungszeichen enthält Leerzeichen'],
          ],
        },
        {
          type: 'compare',
          items: [
            { label: 'Zuweisung falsch', code: 'name = "Lena"\n$name="Lena"', tone: 'err', md: 'Mit Leerzeichen hält die Shell `name` für einen Befehl. Mit `$` setzt sie erst den alten Wert ein.' },
            { label: 'Zuweisung richtig', code: 'name="Lena"', tone: 'ok', md: 'Kein Leerzeichen, kein `$` links vom `=`.' },
            { label: 'Test falsch', code: 'if [$alter -ge 18]; then', tone: 'err', md: '`[` und `]` brauchen Leerzeichen, sonst entsteht ein Wort wie `[20`.' },
            { label: 'Test richtig', code: 'if [[ $alter -ge 18 ]]; then', tone: 'ok', md: 'Leerzeichen innen auf beiden Seiten.' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-1',
            kind: 'bug',
            title: 'Begrüßung bleibt leer',
            prompt: 'Das Skript meldet `name: command not found` und gibt nur `Hallo ` aus. Klicke die fehlerhafte Zeile an.',
            code: '#!/bin/bash\nname = "Lena"\necho "Hallo $name"',
            bugLines: [2],
            hints: ['Wie sieht eine Zuweisung in Bash aus?'],
            explanation: 'Bei einer Zuweisung darf um `=` kein Leerzeichen stehen. Sonst ruft die Shell den Befehl `name` mit den Argumenten `=` und `Lena` auf. Richtig: `name="Lena"`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-2',
            kind: 'bug',
            title: 'Zähler ändert sich nicht',
            prompt: 'Das Skript meldet `0=5: command not found` und gibt `0` aus. Wo liegt der Fehler?',
            code: '#!/bin/bash\nzaehler=0\n$zaehler=5\necho "$zaehler"',
            bugLines: [3],
            hints: ['Die Meldung verrät, welches Wort die Shell als Befehl ausführen wollte.'],
            explanation: 'Links vom `=` steht nur der Name, ohne `$`. Mit `$` ersetzt die Shell zuerst `$zaehler` durch `0` und versucht dann, `0=5` als Befehl auszuführen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-3',
            kind: 'bug',
            title: 'Klammer ohne Luft',
            prompt: 'Die Meldung lautet `[20: command not found`. Klicke die fehlerhafte Zeile an.',
            code: '#!/bin/bash\nalter=20\nif [$alter -ge 18]; then\n  echo "volljährig"\nfi',
            bugLines: [3],
            hints: ['`[` ist ein eigener Befehl und braucht wie jeder Befehl ein Leerzeichen danach.'],
            explanation: 'Ohne Leerzeichen verschmilzt `[` mit dem Wert zu `[20`. Richtig: `if [ "$alter" -ge 18 ]; then` oder `if [[ $alter -ge 18 ]]; then`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-4',
            kind: 'bug',
            title: 'Unerwartetes Dateiende',
            prompt: 'Bash meldet `syntax error: unexpected end of file`. Welcher Block wird nie geschlossen? Klicke seine **erste** Zeile an.',
            code: '#!/bin/bash\nfor datei in *.txt; do\n  if [[ -s "$datei" ]]; then\n    echo "$datei hat Inhalt"\n  fi',
            bugLines: [2],
            hints: ['Zu jedem `if` gehört ein `fi`, zu jedem `do` ein …?'],
            explanation: 'Die `for`-Schleife braucht ein abschließendes `done`. Bash liest bis zum Dateiende und sucht vergeblich danach – darum zeigt die Meldung aufs Ende, nicht auf die Ursache. Saubere Einrückung macht solche Fehler sichtbar.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-5',
            kind: 'bug',
            title: 'Text oder Zahl?',
            prompt: 'Zwei Vergleiche sind falsch: Einer meldet `integer expression expected` (ab Bash 5.3: `integer expected`), der andere legt still eine Datei namens `10` an. Klicke beide Zeilen an.',
            code: '#!/bin/bash\nantwort="ja"\nanzahl=12\nif [ "$antwort" -eq "ja" ]; then\n  echo "Bestätigt"\nfi\nif [ "$anzahl" > 10 ]; then\n  echo "Mehr als zehn"\nfi',
            bugLines: [4, 7],
            hints: ['`-eq` vergleicht Zahlen, `=` vergleicht Text.', 'Was bedeutet `>` außerhalb von `[[ ]]` für die Shell?'],
            explanation: 'Text vergleichst du mit `=` (`[ "$antwort" = "ja" ]`), Zahlen mit `-eq`, `-gt`, `-lt` (`[ "$anzahl" -gt 10 ]`). In `[ ]` ist `>` eine Umleitung: Die Ausgabe von `[` landet in der Datei `10`, und die Bedingung ist immer wahr.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-6',
            kind: 'bug',
            title: 'Datei mit Leerzeichen',
            prompt: 'Die Datei wird angelegt, aber der Test meldet `binary operator expected`. Klicke die fehlerhafte Zeile an.',
            code: '#!/bin/bash\ndatei="mein bericht.txt"\ntouch "$datei"\nif [ -f $datei ]; then\n  echo "gefunden"\nfi',
            bugLines: [4],
            hints: ['Wie viele Wörter wird `$datei` ohne Anführungszeichen?'],
            explanation: 'Ohne Anführungszeichen zerfällt `$datei` in `mein` und `bericht.txt`. `[` sieht dann `-f mein bericht.txt` und versteht das nicht. Darum: Variablen immer in `"…"`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-7',
            kind: 'bug',
            title: 'Schleife über ls',
            prompt: 'Bei der Datei `mein bericht.txt` meldet `wc` zwei fehlende Dateien: `mein` und `bericht.txt`. Klicke die Ursache an.',
            code: '#!/bin/bash\nfor datei in $(ls *.txt); do\n  wc -l "$datei"\ndone',
            bugLines: [2],
            hints: ['Die Ausgabe von `$(ls)` wird an Leerzeichen zerlegt.'],
            explanation: 'Schreibe `for datei in *.txt; do`. Das Muster liefert jeden Dateinamen als **ein** Wort, auch mit Leerzeichen. `$(ls …)` macht aus einem Namen mit Leerzeichen zwei Wörter – und ist außerdem langsamer.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-8',
            kind: 'match',
            title: 'Meldung und Ursache',
            prompt: 'Ordne jeder Fehlermeldung die wahrscheinlichste Ursache zu.',
            pairs: [
              { left: 'syntax error: unexpected end of file', right: 'fi, done oder ein Anführungszeichen fehlt' },
              { left: 'integer expression expected', right: '-eq oder -gt mit einem Text' },
              { left: 'too many arguments', right: 'Variable ohne Anführungszeichen enthält Leerzeichen' },
              { left: 'command not found', right: 'Leerzeichen um = bei einer Zuweisung' },
            ],
            hints: ['Lies die Meldung wörtlich: Was hat die Shell erwartet?'],
            explanation: 'Fehlermeldungen der Shell sind knapp, aber präzise. Wer die häufigsten wiedererkennt, findet die Ursache meist in Sekunden.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-bug-9',
            kind: 'script',
            title: 'Skript reparieren',
            fileName: 'hallo.sh',
            prompt: 'Das Skript soll `Hallo NAME` ausgeben. Ohne Argument soll es `Bitte einen Namen angeben` auf stderr schreiben und mit 1 enden. Es enthält zwei Fehler – repariere sie.',
            starter: '#!/bin/bash\nname = "$1"\nif [$name == ""]; then\n  echo "Bitte einen Namen angeben" >&2\n  exit 1\nfi\necho "Hallo $name"\n',
            solution: '#!/bin/bash\nname="$1"\nif [ "$name" == "" ]; then\n  echo "Bitte einen Namen angeben" >&2\n  exit 1\nfi\necho "Hallo $name"\n',
            tests: [
              { name: 'Ein Name', args: ['Kim'], expectStdout: 'Hallo Kim', expectExit: 0 },
              { name: 'Name mit Leerzeichen', args: ['Kim Lee'], expectStdout: 'Hallo Kim Lee', expectExit: 0 },
              { name: 'Ohne Argument', expectStdout: '', expectExit: 1, expectStderrContains: ['Bitte einen Namen angeben'] },
            ],
            hints: ['Zeile 2: Zuweisung. Zeile 3: Leerzeichen und Anführungszeichen im Test.', '`name="$1"` und `if [ "$name" == "" ]; then`'],
            explanation: 'Der erste Fehler (`name = …`) sorgt dafür, dass `name` leer bleibt. Der zweite fällt erst auf, wenn der Name ein Leerzeichen enthält. Mit `[[ -z $name ]]` wäre der Test noch robuster.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l3',
      title: 'ShellCheck und Best Practices',
      blocks: [
        {
          type: 'callout',
          tone: 'info',
          title: 'ShellCheck – die Rechtschreibprüfung für Skripte',
          md: '**ShellCheck** ist ein Programm, das Skripte liest, ohne sie auszuführen, und typische Fehler meldet: fehlende Anführungszeichen, `$(ls)`-Schleifen, falsche Vergleiche. Du installierst es mit der Paketverwaltung (`sudo apt install shellcheck`) oder nutzt die Webseite shellcheck.net. Im Labor gibt es ShellCheck nicht – auf deinem eigenen Rechner solltest du jedes Skript damit prüfen.',
        },
        {
          type: 'code',
          title: 'So sieht eine ShellCheck-Meldung aus',
          code: '$ shellcheck pruefe.sh\n\nIn pruefe.sh line 4:\nif [ -f $datei ]; then\n        ^----^ SC2086 (info): Double quote to prevent globbing and word splitting.\n\nDid you mean:\nif [ -f "$datei" ]; then',
        },
        {
          type: 'cards',
          columns: 3,
          items: [
            { icon: '📜', title: 'Shebang', md: 'Erste Zeile `#!/bin/bash` oder `#!/usr/bin/env bash`.', tone: 'info' },
            { icon: '🛑', title: 'Strenger Modus', md: '`set -euo pipefail`: bei Fehlern, leeren Variablen und kaputten Pipes abbrechen.', tone: 'info' },
            { icon: '💬', title: 'Immer quoten', md: '`"$var"`, `"$@"`, `"$(befehl)"` – außer du willst ausdrücklich Wörter trennen.', tone: 'ok' },
            { icon: '📣', title: 'Fehler nach stderr', md: '`echo "Fehler: …" >&2` und ein Exit-Code ungleich 0.', tone: 'ok' },
            { icon: '🧩', title: 'Funktionen', md: 'Kleine Funktionen mit `local`, Einstieg über `main "$@"`.', tone: 'ok' },
            { icon: '❓', title: 'Hilfe', md: 'Ohne passende Argumente eine `Verwendung: …`-Zeile ausgeben.', tone: 'ok' },
          ],
        },
        {
          type: 'anatomy',
          title: 'Ein Skript nach allen Regeln',
          parts: [
            { label: 'Shebang', color: 'gray', code: '#!/usr/bin/env bash\n', note: 'sucht bash im PATH' },
            { label: 'Strenger Modus', color: 'red', code: 'set -euo pipefail\n\n', note: 'Fehler nicht stillschweigend übergehen' },
            { label: 'Hilfsfunktion', color: 'orange', code: 'fehler() {\n  echo "Fehler: $1" >&2\n  exit 1\n}\n\n', note: 'einheitliche Fehlermeldung auf stderr' },
            { label: 'Hauptlogik', color: 'blue', code: 'main() {\n  local datei="${1:-}"\n  [[ -f "$datei" ]] || fehler "$datei fehlt"\n  wc -l < "$datei"\n}\n\n', note: 'lokale Variablen, Argumente prüfen' },
            { label: 'Einstieg', color: 'green', code: 'main "$@"', note: 'alle Argumente unverändert weitergeben' },
          ],
        },
        {
          type: 'compare',
          items: [
            { label: 'Fehler auf stdout', code: 'echo "Datei fehlt"\nexit 0', tone: 'err', md: 'Landet in Pipes und Umleitungen zwischen den Daten. Der Aufrufer hält den Lauf für erfolgreich.' },
            { label: 'Fehler auf stderr', code: 'echo "Fehler: Datei fehlt" >&2\nexit 1', tone: 'ok', md: 'Bleibt sichtbar, auch wenn stdout umgeleitet ist. `&&` und `if` erkennen den Fehlschlag.' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-best-1',
            kind: 'multi',
            title: 'Gute Gewohnheiten',
            prompt: 'Welche Aussagen sind gute Praxis für Shell-Skripte? Mehrere Antworten sind richtig.',
            options: [
              'Variablen in doppelte Anführungszeichen setzen: `"$datei"`',
              'Fehlermeldungen mit `>&2` auf stderr schreiben',
              'Über Dateien mit `for f in $(ls)` iterieren',
              'Bei Fehlern mit einem Exit-Code ungleich 0 enden',
              'Fehler mit `2>/dev/null` grundsätzlich ausblenden, damit die Ausgabe sauber bleibt',
            ],
            answers: [0, 1, 3],
            hints: ['Zwei der Aussagen verstecken Probleme, statt sie zu lösen.'],
            explanation: 'Quoting, stderr und Exit-Codes machen Skripte robust und für andere Programme auswertbar. `$(ls)` zerlegt Dateinamen falsch. Fehler pauschal wegzuwerfen macht die Fehlersuche später sehr schwer.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-best-2',
            kind: 'quiz',
            title: 'Was macht ShellCheck?',
            prompt: 'Was tut `shellcheck skript.sh`?',
            options: [
              'Es führt das Skript in einer geschützten Umgebung aus.',
              'Es liest das Skript und meldet typische Fehler, ohne es auszuführen.',
              'Es repariert alle Fehler automatisch.',
              'Es zeigt jeden Befehl während der Ausführung an, wie `bash -x`.',
            ],
            answer: 1,
            hints: ['Man nennt so etwas „statische Analyse“.'],
            explanation: 'ShellCheck analysiert den Text des Skripts. Es macht Vorschläge, ändert aber nichts. Für den Ablauf zur Laufzeit ist `bash -x` zuständig.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-best-3',
            kind: 'script',
            title: 'Sauber scheitern',
            fileName: 'pruefe.sh',
            prompt: 'Vervollständige `pruefe.sh DATEI`:\n\n- Ohne genau ein Argument: `Verwendung: pruefe.sh DATEI` auf stderr, Exit-Code 2.\n- Fehlt die Datei: über die Funktion `fehler` die Meldung `Fehler: DATEI fehlt` auf stderr, Exit-Code 1.\n- Sonst: `OK: DATEI hat N Zeilen`.',
            setup: { files: { 'daten.txt': 'eins\nzwei\ndrei\n' } },
            starter: '#!/bin/bash\nset -euo pipefail\n\n# fehler MELDUNG – "Fehler: MELDUNG" auf stderr, dann Ende mit 1\nfehler() {\n  echo "Fehler: $1"\n}\n\nmain() {\n  echo "OK: $1 hat $(wc -l < "$1") Zeilen"\n}\n\nmain "$@"\n',
            solution: '#!/bin/bash\nset -euo pipefail\n\n# fehler MELDUNG – "Fehler: MELDUNG" auf stderr, dann Ende mit 1\nfehler() {\n  echo "Fehler: $1" >&2\n  exit 1\n}\n\nmain() {\n  if [[ $# -ne 1 ]]; then\n    echo "Verwendung: pruefe.sh DATEI" >&2\n    exit 2\n  fi\n  [[ -f "$1" ]] || fehler "$1 fehlt"\n  echo "OK: $1 hat $(wc -l < "$1") Zeilen"\n}\n\nmain "$@"\n',
            tests: [
              { name: 'Datei vorhanden', args: ['daten.txt'], expectStdout: 'OK: daten.txt hat 3 Zeilen', expectExit: 0 },
              { name: 'Datei fehlt', args: ['fehlt.txt'], expectStdout: '', expectExit: 1, expectStderrContains: ['Fehler: fehlt.txt fehlt'] },
              { name: 'Kein Argument', expectExit: 2, expectStderrContains: ['Verwendung: pruefe.sh DATEI'] },
            ],
            requires: [{ pattern: '>&2', message: 'Fehlermeldungen gehören auf stderr (>&2).' }],
            hints: [
              'In `fehler` fehlen `>&2` und `exit 1`.',
              'In `main` zuerst `$#` prüfen, dann mit `[[ -f "$1" ]] || fehler "$1 fehlt"` die Datei.',
            ],
            explanation: 'Weil `main "$@"` alle Argumente weiterreicht, funktioniert `$#` in `main` genauso wie im Skript. Die Kurzform `bedingung || fehler …` liest sich wie ein Satz: „Datei existiert – oder Fehler“.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l4',
      title: 'Projekt 1: Backup-Skript',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '🧾', title: 'Argumente', text: 'QUELLE und ZIEL vorhanden?' },
            { icon: '📁', title: 'Quelle prüfen', text: 'ist es ein Ordner?' },
            { icon: '🏗️', title: 'Ziel anlegen', text: 'mkdir -p' },
            { icon: '📄', title: 'Kopieren', text: 'jede Datei mit Datum im Namen' },
            { icon: '📊', title: 'Bilanz', text: 'Anzahl ausgeben' },
          ],
        },
        {
          type: 'fsTree',
          title: 'Vorher und nachher',
          root: {
            name: '~',
            children: [
              { name: 'projekt', children: [{ name: 'notizen.txt' }, { name: 'plan.txt' }, { name: 'alt', children: [{ name: 'entwurf.txt' }], note: 'Unterordner – wird übersprungen' }] },
              { name: 'sicherung', note: 'legt das Skript an', children: [{ name: 'notizen_2026-12-15.txt' }, { name: 'plan_2026-12-15.txt' }] },
            ],
          },
          highlight: ['sicherung'],
        },
        {
          type: 'text',
          md: 'Du baust das Skript in drei Stufen. Jede Stufe übernimmt den Code der vorigen. Am Ende ruft man es so auf: `bash backup.sh projekt sicherung 2026-12-15`. Das Datum ist ein optionales drittes Argument – fehlt es, nimmt das Skript das heutige Datum.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-backup-1',
            kind: 'script',
            title: 'Stufe 1: Argumente prüfen',
            fileName: 'backup.sh',
            prompt: 'Ergänze die Prüfungen:\n\n- Fehlt QUELLE oder ZIEL: `Verwendung: backup.sh QUELLE ZIEL` auf stderr, Exit-Code 2.\n- Ist QUELLE kein Ordner: `Fehler: QUELLE ist kein Ordner` auf stderr, Exit-Code 1.\n- Sonst wie bisher `Sichere QUELLE nach ZIEL`.',
            setup: { files: PROJEKT },
            starter: '#!/bin/bash\nset -euo pipefail\n\nquelle="${1:-}"\nziel="${2:-}"\n\n# Prüfungen hier ergänzen\n\necho "Sichere $quelle nach $ziel"\n',
            solution: BACKUP_1,
            tests: [
              { name: 'Gültiger Aufruf', args: ['projekt', 'sicherung'], expectStdout: 'Sichere projekt nach sicherung', expectExit: 0 },
              { name: 'Ohne Argumente', expectExit: 2, expectStderrContains: ['Verwendung: backup.sh QUELLE ZIEL'] },
              { name: 'Nur Quelle', args: ['projekt'], expectExit: 2, expectStderrContains: ['Verwendung'] },
              { name: 'Quelle fehlt', args: ['gibtsnicht', 'sicherung'], expectExit: 1, expectStderrContains: ['Fehler: gibtsnicht ist kein Ordner'] },
            ],
            hints: [
              '`-z "$var"` ist wahr, wenn die Variable leer ist. `||` verknüpft zwei Bedingungen in `[[ ]]`.',
              '`if [[ ! -d "$quelle" ]]; then … fi` prüft, ob die Quelle **kein** Ordner ist.',
            ],
            explanation: '`${1:-}` liefert einen leeren String, wenn das Argument fehlt. Ohne `:-` würde `set -u` das Skript sofort mit einer unverständlichen Meldung abbrechen. So kannst du selbst eine hilfreiche Meldung ausgeben.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-backup-2',
            kind: 'script',
            title: 'Stufe 2: Ziel anlegen und kopieren',
            fileName: 'backup.sh',
            prompt: 'Lege nach der Meldung den Zielordner an (auch verschachtelt, z. B. `archiv/2026`). Kopiere dann jede **Datei** aus der Quelle hinein (Unterordner überspringen) und gib pro Datei `kopiert: NAME` aus. Zum Schluss: `N Dateien gesichert`.',
            setup: { files: PROJEKT },
            starter: BACKUP_1,
            solution: BACKUP_2,
            tests: [
              {
                name: 'projekt sichern',
                args: ['projekt', 'sicherung'],
                expectStdout: 'Sichere projekt nach sicherung\nkopiert: notizen.txt\nkopiert: plan.txt\n2 Dateien gesichert',
                expectFiles: [
                  { path: 'sicherung/notizen.txt', equals: 'Idee: Shell lernen\n' },
                  { path: 'sicherung/plan.txt', exists: true },
                  { path: 'sicherung/alt', exists: false },
                ],
              },
              {
                name: 'Verschachteltes Ziel',
                args: ['projekt', 'archiv/2026'],
                expectFiles: [{ path: 'archiv/2026/plan.txt', contains: 'Skripte' }],
              },
            ],
            hints: [
              '`mkdir -p "$ziel"` legt auch Elternordner an und meckert nicht, wenn es den Ordner schon gibt.',
              'Schleife: `for datei in "$quelle"/*; do` … `done`. Mit `[[ -f "$datei" ]] || continue` überspringst du Ordner.',
              '`$(basename "$datei")` liefert nur den Dateinamen ohne Ordner. Zähler: vor der Schleife `anzahl=0`, darin `anzahl=$((anzahl + 1))`.',
            ],
            explanation: 'Das Muster `"$quelle"/*` liefert auch den Unterordner `alt`. Ohne die Prüfung mit `-f` würde `cp` daran scheitern, und `set -e` bräche das Skript ab. `((anzahl++))` ist hier tückisch: Beim Wert 0 ist sein Exit-Code 1, und `set -e` beendet das Skript.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-backup-pred',
            kind: 'predict',
            title: 'Neuer Dateiname',
            prompt: 'Stufe 3 baut den Namen mit Parameter-Expansion zusammen. Was gibt dieser Code aus?',
            code: 'name="bericht.final.txt"\nstempel="2026-12-15"\necho "${name%.*}_$stempel.${name##*.}"',
            expected: 'bericht.final_2026-12-15.txt',
            options: ['bericht_2026-12-15.final.txt', 'bericht.final_2026-12-15.txt', 'bericht_2026-12-15.txt', 'bericht.final.txt_2026-12-15'],
            hints: ['`%.*` entfernt das **kürzeste** passende Ende, `##*.` den **längsten** passenden Anfang.'],
            explanation: '`${name%.*}` schneidet nur die letzte Endung ab: `bericht.final`. `${name##*.}` entfernt alles bis zum letzten Punkt: `txt`. Dazwischen steht `_2026-12-15`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-backup-3',
            kind: 'script',
            title: 'Stufe 3: Datum im Dateinamen',
            fileName: 'backup.sh',
            prompt: 'Jede Kopie bekommt das Datum vor der Endung: aus `plan.txt` wird `plan_2026-12-15.txt`. Das Datum kommt aus dem optionalen dritten Argument, sonst aus `date +%F` (liefert das heutige Datum als `JJJJ-MM-TT`). Gib pro Datei `kopiert: ALT -> NEU` aus.',
            setup: { files: PROJEKT },
            starter: BACKUP_2,
            solution: BACKUP_3,
            tests: [
              {
                name: 'Mit festem Datum',
                args: ['projekt', 'sicherung', '2026-12-15'],
                expectStdout: 'Sichere projekt nach sicherung\nkopiert: notizen.txt -> notizen_2026-12-15.txt\nkopiert: plan.txt -> plan_2026-12-15.txt\n2 Dateien gesichert',
                expectFiles: [
                  { path: 'sicherung/notizen_2026-12-15.txt', equals: 'Idee: Shell lernen\n' },
                  { path: 'sicherung/plan_2026-12-15.txt', exists: true },
                  { path: 'sicherung/plan.txt', exists: false },
                ],
              },
              { name: 'Ohne Datum (heute)', args: ['projekt', 'sicherung'], expectStdoutContains: ['2 Dateien gesichert', 'kopiert: plan.txt -> plan_'] },
            ],
            hints: [
              '`stempel="${3:-$(date +%F)}"` nimmt das dritte Argument oder das heutige Datum.',
              'In der Schleife: `name="$(basename "$datei")"` und `neu="${name%.*}_$stempel.${name##*.}"`.',
            ],
            explanation: 'Weil das Datum als Argument übergeben werden kann, lässt sich das Skript zuverlässig testen – ein Test mit `date` hätte jeden Tag ein anderes Ergebnis. Dateien ohne Endung würden hier `name_DATUM.name` heißen. Willst du das abfangen, prüfe vorher mit `[[ $name == *.* ]]`.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l5',
      title: 'Projekt 2: Log-Analyse-Report',
      blocks: [
        {
          type: 'compare',
          items: [
            { label: 'Rohdaten', code: '2026-12-15 08:02:30 ERROR db: Abfrage fehlgeschlagen\n2026-12-15 08:03:15 WARN auth: Falsches Passwort\n…', tone: 'neutral', md: '`server.log`: Datum, Uhrzeit, Level, Quelle, Nachricht.' },
            { label: 'Ziel: der Report', code: '=== Log-Report: server.log ===\nZeilen gesamt: 12\nERROR: 4\nWARN:  3\nINFO:  5\nTop-Quellen:\n  db     5\n  web    4\n  auth   2', tone: 'ok', md: 'Zahlen sauber untereinander – dafür sorgt `printf`.' },
          ],
        },
        {
          type: 'text',
          md: '`printf` gibt Text nach einer **Formatvorlage** aus. Platzhalter wie `%s` (Text) und `%d` (Zahl) werden der Reihe nach durch die Argumente ersetzt. Eine Zahl im Platzhalter legt die Breite fest, ein `-` davor richtet links aus. Anders als `echo` hängt `printf` keinen Zeilenumbruch an – den schreibst du als `\\n`.',
        },
        {
          type: 'table',
          head: ['Format', 'Argument', 'Ausgabe'],
          rows: [
            ["`printf '%s\\n'`", '`web`', '`web`'],
            ["`printf '[%6s]\\n'`", '`web`', '`[   web]`'],
            ["`printf '[%-6s]\\n'`", '`web`', '`[web   ]`'],
            ["`printf '[%3d]\\n'`", '`7`', '`[  7]`'],
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Spalten mit printf',
          steps: [
            { cmd: "printf '%-6s %d\\n' \"ERROR:\" 4", out: 'ERROR: 4' },
            { cmd: "printf '%-6s %d\\n' \"WARN:\" 3", out: 'WARN:  3' },
            { cmd: "printf '  %-6s %d\\n' db 5 web 4", out: '  db     5\n  web    4' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'grep -c und set -e',
          md: '`grep -c` gibt bei 0 Treffern `0` aus – endet aber mit Exit-Code 1. In `x=$(grep -c …)` beendet `set -e` dann das ganze Skript, ohne Meldung. Abhilfe: `grep -c … || true`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-log-1',
            kind: 'predict',
            title: 'Formatierte Zeile',
            prompt: 'Was gibt dieser Befehl aus? Achte auf jedes Leerzeichen.',
            code: "printf '%-8s|%3d|\\n' \"web\" 4",
            expected: 'web     |  4|',
            options: ['web     |  4|', '     web|4  |', 'web|4|', 'web     |4  |'],
            hints: ['`%-8s`: links ausgerichtet auf 8 Zeichen. `%3d`: rechts ausgerichtet auf 3 Zeichen.'],
            explanation: '`web` wird rechts mit 5 Leerzeichen auf 8 Zeichen aufgefüllt. Die `4` bekommt links 2 Leerzeichen. Zahlen rechtsbündig, Text linksbündig – so entstehen saubere Tabellen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-log-2',
            kind: 'script',
            title: 'Stufe 1: Level zählen',
            fileName: 'report.sh',
            prompt: 'Zähle die Zeilen mit ` ERROR `, ` WARN ` und ` INFO ` in der Logdatei (`$1`) und gib sie so aus (Label auf 6 Zeichen linksbündig, dann ein Leerzeichen und die Zahl):\n\n- `ERROR: 4`\n- `WARN:  3`\n- `INFO:  5`\n\nAchtung: Auch ein Log ohne Warnungen muss funktionieren.',
            setup: { files: { 'server.log': SERVER_LOG, 'mini.log': MINI_LOG } },
            starter: "#!/bin/bash\nset -euo pipefail\nlog=\"$1\"\n\n# zaehle LEVEL – gibt die Anzahl der Zeilen mit diesem Level aus\nzaehle() {\n  grep -c \" $1 \" \"$log\"\n}\n\nanz_error=$(zaehle ERROR)\nprintf '%-6s %d\\n' \"ERROR:\" \"$anz_error\"\n",
            solution: "#!/bin/bash\nset -euo pipefail\nlog=\"$1\"\n\n# zaehle LEVEL – gibt die Anzahl der Zeilen mit diesem Level aus\nzaehle() {\n  grep -c \" $1 \" \"$log\" || true\n}\n\nanz_error=$(zaehle ERROR)\nanz_warn=$(zaehle WARN)\nanz_info=$(zaehle INFO)\nprintf '%-6s %d\\n' \"ERROR:\" \"$anz_error\"\nprintf '%-6s %d\\n' \"WARN:\" \"$anz_warn\"\nprintf '%-6s %d\\n' \"INFO:\" \"$anz_info\"\n",
            tests: [
              { name: 'server.log', args: ['server.log'], expectStdout: 'ERROR: 4\nWARN:  3\nINFO:  5' },
              { name: 'Log ohne Warnungen', args: ['mini.log'], expectStdout: 'ERROR: 1\nWARN:  0\nINFO:  6' },
            ],
            hints: [
              'Ruf `zaehle` noch für WARN und INFO auf und gib alles mit demselben `printf`-Format aus.',
              'Beim zweiten Test bricht das Skript still ab. Lies den Kasten über `grep -c` und `set -e`.',
              'In der Funktion: `grep -c " $1 " "$log" || true`',
            ],
            explanation: 'Die Leerzeichen im Muster `" ERROR "` verhindern Treffer in Nachrichten wie „ERRORS“. `|| true` macht den Exit-Code der Funktion zu 0, die Ausgabe `0` von grep bleibt erhalten.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-log-3',
            kind: 'script',
            title: 'Stufe 2: Top-3 der Quellen',
            fileName: 'top.sh',
            prompt: 'Feld 4 jeder Zeile ist die Quelle mit Doppelpunkt, z. B. `db:`. Gib die drei häufigsten Quellen ohne Doppelpunkt aus – unter der Überschrift `Top-Quellen:`, jede Zeile im Format `printf \'  %-6s %d\\n\' QUELLE ANZAHL`.',
            setup: { files: { 'server.log': SERVER_LOG, 'mini.log': MINI_LOG } },
            starter: '#!/bin/bash\nset -euo pipefail\nlog="$1"\n\necho "Top-Quellen:"\n# Feld 4 holen, Doppelpunkt entfernen, zählen, sortieren, die ersten 3 formatiert ausgeben\n',
            solution: "#!/bin/bash\nset -euo pipefail\nlog=\"$1\"\n\necho \"Top-Quellen:\"\nawk '{print $4}' \"$log\" | tr -d ':' | sort | uniq -c | sort -rn | head -n 3 | while read -r anzahl quelle; do\n  printf '  %-6s %d\\n' \"$quelle\" \"$anzahl\"\ndone\n",
            tests: [
              { name: 'server.log', args: ['server.log'], expectStdout: 'Top-Quellen:\n  db     5\n  web    4\n  auth   2' },
              { name: 'mini.log', args: ['mini.log'], expectStdout: 'Top-Quellen:\n  mail   4\n  dns    2\n  ftp    1' },
            ],
            hints: [
              "Die Kette: `awk '{print $4}' \"$log\" | tr -d ':' | sort | uniq -c | sort -rn | head -n 3`",
              'Hänge `| while read -r anzahl quelle; do … done` an – `read` zerlegt `      5 db` in Zahl und Name.',
            ],
            explanation: '`tr -d \':\'` löscht jeden Doppelpunkt. Die Top-N-Kette kennst du aus der vorigen Einheit; neu ist nur, dass `while read` jede Ergebniszeile in Variablen zerlegt, damit `printf` sie formatieren kann.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-log-4',
            kind: 'script',
            title: 'Stufe 3: Der komplette Report',
            fileName: 'report.sh',
            prompt: 'Setze alles zu einem Skript mit Funktionen zusammen. Fehlt die Datei, gib `Fehler: Datei nicht gefunden: NAME` auf stderr aus und ende mit 1. Sonst:\n\n- `=== Log-Report: NAME ===`\n- `Zeilen gesamt: N`\n- die drei Level-Zeilen aus Stufe 1\n- der Top-3-Block aus Stufe 2',
            setup: { files: { 'server.log': SERVER_LOG, 'mini.log': MINI_LOG } },
            starter: "#!/bin/bash\nset -euo pipefail\n\nzaehle() {\n  grep -c \" $1 \" \"$log\" || true\n}\n\ntop_quellen() {\n  # Top-3-Kette aus Stufe 2\n  :\n}\n\nmain() {\n  log=\"${1:-}\"\n  # Datei prüfen, Kopf, Level, Top-Quellen\n}\n\nmain \"$@\"\n",
            solution: "#!/bin/bash\nset -euo pipefail\n\nzaehle() {\n  grep -c \" $1 \" \"$log\" || true\n}\n\ntop_quellen() {\n  awk '{print $4}' \"$log\" | tr -d ':' | sort | uniq -c | sort -rn | head -n 3 | while read -r anzahl quelle; do\n    printf '  %-6s %d\\n' \"$quelle\" \"$anzahl\"\n  done\n}\n\nmain() {\n  log=\"${1:-}\"\n  if [[ ! -f \"$log\" ]]; then\n    echo \"Fehler: Datei nicht gefunden: $log\" >&2\n    exit 1\n  fi\n  echo \"=== Log-Report: $log ===\"\n  echo \"Zeilen gesamt: $(wc -l < \"$log\")\"\n  for level in ERROR WARN INFO; do\n    printf '%-6s %d\\n' \"$level:\" \"$(zaehle \"$level\")\"\n  done\n  echo \"Top-Quellen:\"\n  top_quellen\n}\n\nmain \"$@\"\n",
            tests: [
              {
                name: 'server.log',
                args: ['server.log'],
                expectStdout: '=== Log-Report: server.log ===\nZeilen gesamt: 12\nERROR: 4\nWARN:  3\nINFO:  5\nTop-Quellen:\n  db     5\n  web    4\n  auth   2',
              },
              {
                name: 'mini.log',
                args: ['mini.log'],
                expectStdout: '=== Log-Report: mini.log ===\nZeilen gesamt: 7\nERROR: 1\nWARN:  0\nINFO:  6\nTop-Quellen:\n  mail   4\n  dns    2\n  ftp    1',
              },
              { name: 'Datei fehlt', args: ['weg.log'], expectExit: 1, expectStderrContains: ['Fehler: Datei nicht gefunden: weg.log'] },
            ],
            requires: [{ pattern: 'main "\\$@"', message: 'Rufe main mit "$@" auf.' }],
            hints: [
              'Kopiere die Pipeline aus Stufe 2 in `top_quellen`.',
              'Statt dreimal `printf` geht auch eine Schleife: `for level in ERROR WARN INFO; do printf \'%-6s %d\\n\' "$level:" "$(zaehle "$level")"; done`',
            ],
            explanation: 'Jede Funktion erledigt eine Aufgabe, `main` erzählt den Ablauf. So kannst du später z. B. eine Top-5 einbauen, ohne den Rest anzufassen. `log` ist hier bewusst nicht `local`, weil `zaehle` und `top_quellen` es lesen.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l6',
      title: 'Projekt 3: Aufräumen mit Trockenlauf',
      blocks: [
        {
          type: 'fsTree',
          title: 'Was soll weg?',
          root: {
            name: 'projekt',
            children: [
              { name: 'a.tmp' },
              { name: 'b.txt' },
              { name: 'notizen.txt' },
              { name: 'cache', children: [{ name: 'c.tmp' }, { name: 'd.log' }] },
            ],
          },
          highlight: ['a.tmp', 'c.tmp'],
        },
        {
          type: 'compare',
          items: [
            { label: 'Trockenlauf (Standard)', code: '$ bash aufraeumen.sh projekt\nWürde löschen: projekt/a.tmp\nWürde löschen: projekt/cache/c.tmp', tone: 'info', md: 'Zeigt nur an, was passieren würde. Nichts wird verändert.' },
            { label: 'Ernstfall', code: '$ bash aufraeumen.sh --loeschen projekt\nGelöscht: projekt/a.tmp\nGelöscht: projekt/cache/c.tmp', tone: 'warn', md: 'Löscht wirklich – nur mit ausdrücklicher Option.' },
          ],
        },
        {
          type: 'text',
          md: 'Ein **Trockenlauf** (englisch *dry run*) zeigt, was ein Skript tun würde, ohne es zu tun. Bei allem, was löscht oder überschreibt, sollte das der Standard sein. `find ORDNER -type f -name \'*.tmp\'` sucht rekursiv – also auch in allen Unterordnern – nach passenden Namen, `-type f` beschränkt die Suche auf Dateien. Das Muster steht in Anführungszeichen, damit **find** es auswertet und nicht schon die Shell.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-aufr-1',
            kind: 'terminal',
            title: 'Kandidaten finden',
            prompt: 'Lass dir mit `find` alle Dateien mit der Endung `.tmp` im Ordner `projekt` anzeigen – auch in Unterordnern.',
            setup: { files: AUFRAEUMEN },
            hints: ["`find ORDNER -name 'MUSTER'`", "`find projekt -type f -name '*.tmp'`"],
            solution: ["find projekt -type f -name '*.tmp'"],
            checks: [
              { label: 'find benutzt', type: 'commandUsed', pattern: 'find\\s+projekt' },
              { label: 'a.tmp gefunden', type: 'outputContains', text: 'projekt/a.tmp' },
              { label: 'c.tmp im Unterordner gefunden', type: 'outputContains', text: 'projekt/cache/c.tmp' },
            ],
            explanation: 'find durchsucht den Ordner rekursiv. `-type f` beschränkt auf Dateien, `-name` vergleicht den Dateinamen mit dem Muster.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-aufr-2',
            kind: 'quiz',
            title: 'Warum die Anführungszeichen?',
            prompt: 'Warum schreibt man `find . -name \'*.tmp\'` und nicht `find . -name *.tmp`?',
            options: [
              'Ohne Anführungszeichen kann die Shell `*.tmp` schon vorher durch Dateinamen im aktuellen Ordner ersetzen.',
              'find versteht nur Muster in einfachen Anführungszeichen.',
              'Ohne Anführungszeichen sucht find nur im aktuellen Ordner.',
              'Das ist reine Geschmackssache.',
            ],
            answer: 0,
            hints: ['Wer wertet ein unquotiertes `*` zuerst aus – die Shell oder find?'],
            explanation: 'Liegt im aktuellen Ordner z. B. `x.tmp`, macht die Shell aus `*.tmp` das Wort `x.tmp`, und find sucht nur noch nach genau diesem Namen. Mit Anführungszeichen bekommt find das Muster unverändert.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-aufr-3',
            kind: 'script',
            title: 'Stufe 1: Trockenlauf',
            fileName: 'aufraeumen.sh',
            prompt: 'Gib für jede `.tmp`-Datei im Ordner `$1` (Standard: `.`) die Zeile `Würde löschen: PFAD` aus – alphabetisch sortiert. Lösche noch nichts.',
            setup: { files: AUFRAEUMEN },
            starter: '#!/bin/bash\nset -euo pipefail\n\nordner="${1:-.}"\n\n# .tmp-Dateien finden, sortieren und anzeigen\n',
            solution: AUFR_1,
            tests: [
              {
                name: 'projekt',
                args: ['projekt'],
                expectStdout: 'Würde löschen: projekt/a.tmp\nWürde löschen: projekt/cache/c.tmp',
                expectFiles: [{ path: 'projekt/a.tmp', exists: true }, { path: 'projekt/cache/c.tmp', exists: true }],
              },
              { name: 'Ordner ohne .tmp', args: ['projekt/leer'], setup: { dirs: ['projekt/leer'] }, expectStdout: '' },
            ],
            requires: [{ pattern: 'find', message: 'Benutze find.' }],
            hints: [
              "`find \"$ordner\" -type f -name '*.tmp' | sort` liefert die Pfade.",
              'Hänge `| while read -r datei; do echo "Würde löschen: $datei"; done` an.',
            ],
            explanation: 'find gibt Treffer in der Reihenfolge des Dateisystems aus, die von Rechner zu Rechner anders sein kann. `sort` macht die Ausgabe vorhersagbar – wichtig für Tests und für Menschen, die sie lesen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-aufr-4',
            kind: 'script',
            title: 'Stufe 2: Optionen mit case',
            fileName: 'aufraeumen.sh',
            prompt: 'Werte das erste Argument mit `case` aus:\n\n- `--loeschen`: wirklich löschen und `Gelöscht: PFAD` ausgeben (danach mit `shift` zum Ordner weiterrücken).\n- `--hilfe`: `Verwendung: aufraeumen.sh [--loeschen] ORDNER` ausgeben, Exit-Code 0.\n- jede andere Option mit `-`: `Unbekannte Option: …` auf stderr, Exit-Code 2.\n- sonst: Trockenlauf wie bisher.',
            setup: { files: AUFRAEUMEN },
            starter: AUFR_1,
            solution: AUFR_2,
            tests: [
              {
                name: 'Trockenlauf',
                args: ['projekt'],
                expectStdout: 'Würde löschen: projekt/a.tmp\nWürde löschen: projekt/cache/c.tmp',
                expectFiles: [{ path: 'projekt/a.tmp', exists: true }],
              },
              {
                name: '--loeschen',
                args: ['--loeschen', 'projekt'],
                expectStdout: 'Gelöscht: projekt/a.tmp\nGelöscht: projekt/cache/c.tmp',
                expectFiles: [
                  { path: 'projekt/a.tmp', exists: false },
                  { path: 'projekt/cache/c.tmp', exists: false },
                  { path: 'projekt/b.txt', exists: true },
                  { path: 'projekt/cache/d.log', exists: true },
                ],
              },
              { name: '--hilfe', args: ['--hilfe'], expectExit: 0, expectStdoutContains: ['Verwendung: aufraeumen.sh'] },
              { name: 'Unbekannte Option', args: ['-x', 'projekt'], expectExit: 2, expectStderrContains: ['Unbekannte Option: -x'] },
            ],
            requires: [{ pattern: 'case', message: 'Werte die Option mit case aus.' }],
            hints: [
              'Lege vorher `modus="trocken"` fest. Im Zweig `--loeschen)` setzt du `modus="loeschen"; shift`.',
              'Das Muster `-*)` passt auf alles, was mit `-` beginnt – es muss **nach** den bekannten Optionen stehen.',
              'In der Schleife entscheidet `if [[ "$modus" == "loeschen" ]]` zwischen `rm -- "$datei"` und der Trockenlauf-Zeile.',
            ],
            explanation: '`shift` entfernt `$1`, sodass der Ordner danach wieder in `$1` steht. `rm --` beendet die Optionsliste: Auch eine Datei namens `-rf.tmp` würde so als Dateiname behandelt.',
          },
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Zähler in einer Pipe-Schleife',
          md: 'Jedes Glied einer Pipe läuft in einer eigenen **Subshell** – einer Kopie der Shell. Erhöhst du in `… | while read …; do anzahl=$((anzahl + 1)); done` einen Zähler, ändert sich nur die Kopie. Nach der Schleife ist der alte Wert wieder da.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-aufr-5',
            kind: 'predict',
            title: 'Der verschwundene Zähler',
            prompt: 'Was gibt dieses Skript aus?',
            code: "anzahl=0\nprintf 'a\\nb\\nc\\n' | while read -r zeile; do\n  anzahl=$((anzahl + 1))\ndone\necho \"$anzahl\"",
            expected: '0',
            options: ['0', '3', '1', 'nichts'],
            hints: ['Die `while`-Schleife steht rechts von einer Pipe.'],
            explanation: 'Die Schleife zählt in einer Subshell bis 3, aber diese Kopie endet mit der Pipe. Die äußere Variable bleibt 0. Darum zählt Stufe 3 die Dateien separat mit `find … | wc -l`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-aufr-6',
            kind: 'script',
            title: 'Stufe 3: Prüfen und bilanzieren',
            fileName: 'aufraeumen.sh',
            prompt: 'Ergänze zwei Dinge:\n\n- Existiert der Ordner nicht: `Fehler: Ordner NAME fehlt` auf stderr, Exit-Code 1.\n- Am Ende: `Summe: N Datei(en)` mit der Anzahl der gefundenen `.tmp`-Dateien.',
            setup: { files: AUFRAEUMEN },
            starter: AUFR_2,
            solution: AUFR_3,
            tests: [
              {
                name: 'Trockenlauf mit Summe',
                args: ['projekt'],
                expectStdout: 'Würde löschen: projekt/a.tmp\nWürde löschen: projekt/cache/c.tmp\nSumme: 2 Datei(en)',
              },
              {
                name: 'Löschen mit Summe',
                args: ['--loeschen', 'projekt'],
                expectStdout: 'Gelöscht: projekt/a.tmp\nGelöscht: projekt/cache/c.tmp\nSumme: 2 Datei(en)',
                expectFiles: [{ path: 'projekt/a.tmp', exists: false }],
              },
              { name: 'Ordner fehlt', args: ['weg'], expectExit: 1, expectStderrContains: ['Fehler: Ordner weg fehlt'] },
            ],
            hints: [
              'Die Ordnerprüfung kommt direkt nach `ordner=…`: `if [[ ! -d "$ordner" ]]; then … fi`.',
              'Zähle **vor** der Schleife: `anzahl=$(find "$ordner" -type f -name \'*.tmp\' | wc -l)`.',
            ],
            explanation: 'Die Anzahl wird außerhalb der Pipe-Schleife ermittelt, deshalb geht sie nicht verloren. Ohne Ordnerprüfung würde find eine eigene Fehlermeldung schreiben, und `set -o pipefail` bräche mitten im Ablauf ab.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l7',
      title: 'Projekt 4: Benutzer-Report',
      blocks: [
        {
          type: 'anatomy',
          title: 'Eine Zeile aus /etc/passwd',
          parts: [
            { label: 'Name', color: 'blue', code: 'lena', note: 'Feld 1: Anmeldename' },
            { label: 'Passwort', color: 'gray', code: ':x', note: 'Feld 2: x – das Passwort liegt verschlüsselt in /etc/shadow' },
            { label: 'UID', color: 'red', code: ':1000', note: 'Feld 3: Benutzernummer. Ab 1000 meist echte Menschen' },
            { label: 'GID', color: 'orange', code: ':1000', note: 'Feld 4: Nummer der Hauptgruppe' },
            { label: 'Info', color: 'pink', code: ':Lena Berg', note: 'Feld 5: voller Name oder Beschreibung' },
            { label: 'Home', color: 'green', code: ':/home/lena', note: 'Feld 6: Heimatverzeichnis' },
            { label: 'Shell', color: 'purple', code: ':/bin/bash', note: 'Feld 7: Login-Shell; nologin heißt: keine Anmeldung' },
          ],
        },
        {
          type: 'trace',
          title: 'Felder mit IFS=: einlesen',
          code: "while IFS=: read -r name _ uid _ info _ shell; do\n  echo \"$name hat UID $uid\"\ndone <<'EOF'\nroot:x:0:0:root:/root:/bin/bash\nlena:x:1000:1000:Lena Berg:/home/lena:/bin/bash\nEOF",
          steps: [
            { line: 1, note: '`IFS` legt fest, an welchen Zeichen `read` eine Zeile in Felder trennt. `IFS=:` gilt nur für dieses `read`: Es trennt an Doppelpunkten. `_` nimmt unwichtige Felder auf.', vars: { name: 'root', uid: '0', info: 'root', shell: '/bin/bash' }, out: '' },
            { line: 2, note: 'erste Zeile ausgeben', vars: { name: 'root', uid: '0', info: 'root', shell: '/bin/bash' }, out: 'root hat UID 0' },
            { line: 1, note: 'zweite Zeile – das Leerzeichen in „Lena Berg“ stört nicht', vars: { name: 'lena', uid: '1000', info: 'Lena Berg', shell: '/bin/bash' }, out: 'root hat UID 0' },
            { line: 2, note: 'ausgeben', vars: { name: 'lena', uid: '1000', info: 'Lena Berg', shell: '/bin/bash' }, out: 'root hat UID 0\nlena hat UID 1000' },
            { line: 3, note: 'Keine Zeile mehr: `read` liefert einen Fehler-Code, die Schleife endet.', vars: { name: '', uid: '', info: '', shell: '' }, out: 'root hat UID 0\nlena hat UID 1000' },
          ],
        },
        {
          type: 'playground',
          title: 'passwd erkunden',
          md: '`benutzer.txt` ist wie `/etc/passwd` aufgebaut. Die echte Datei kannst du auch untersuchen.',
          setup: { files: { 'benutzer.txt': BENUTZER } },
          suggestions: ["cut -d: -f1,7 benutzer.txt", "awk -F: '{print $5}' benutzer.txt", 'grep nologin benutzer.txt', 'cut -d: -f1 /etc/passwd'],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-benutzer-1',
            kind: 'terminal',
            title: 'Alle Anmeldenamen',
            prompt: 'Speichere alle Anmeldenamen (Feld 1) aus `benutzer.txt` in `namen.txt`.',
            setup: { files: { 'benutzer.txt': BENUTZER } },
            hints: ['Trennzeichen ist der Doppelpunkt.', '`cut -d: -f1 benutzer.txt > namen.txt`'],
            solution: ['cut -d: -f1 benutzer.txt > namen.txt'],
            checks: [{ label: 'namen.txt enthält alle Namen', type: 'fileEquals', path: 'namen.txt', text: 'root\ndaemon\nwww-data\nbackup\nlena\ntom\nsam\nmia\n' }],
            explanation: 'Bei festen Trennzeichen wie `:` ist cut ideal. `awk -F: \'{print $1}\'` liefert dasselbe.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-benutzer-2',
            kind: 'predict',
            title: 'Wer nutzt bash?',
            prompt: 'Was gibt dieser Befehl aus? (`benutzer.txt` siehst du oben im Playground.)',
            setup: { files: { 'benutzer.txt': BENUTZER } },
            code: "awk -F: '/bash$/ {print $1}' benutzer.txt",
            expected: 'root\nlena\nsam\nmia',
            hints: ['`/bash$/` passt auf Zeilen, die mit `bash` enden. Wer hat eine andere Shell?'],
            explanation: '`tom` nutzt `/bin/zsh`, die Systemkonten `nologin`. `$` verankert das Muster am Zeilenende, `-F:` trennt die Felder am Doppelpunkt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-benutzer-3',
            kind: 'script',
            title: 'Stufe 1: Echte Benutzer',
            fileName: 'benutzer.sh',
            prompt: 'Lies die Datei `$1` (Standard: `/etc/passwd`) mit `while IFS=: read` Zeile für Zeile. Gib für jeden Benutzer mit **UID ≥ 1000** aus: `NAME (INFO): SHELL`, z. B. `lena (Lena Berg): /bin/bash`.',
            setup: { files: { 'benutzer.txt': BENUTZER, 'klein.txt': BENUTZER_KLEIN } },
            starter: '#!/bin/bash\nset -euo pipefail\ndatei="${1:-/etc/passwd}"\n\n# Zeile für Zeile lesen, Felder durch : getrennt\n# nur UID >= 1000 ausgeben\n',
            solution: '#!/bin/bash\nset -euo pipefail\ndatei="${1:-/etc/passwd}"\n\nwhile IFS=: read -r name _ uid _ info _ shell; do\n  if (( uid >= 1000 )); then\n    echo "$name ($info): $shell"\n  fi\ndone < "$datei"\n',
            tests: [
              {
                name: 'benutzer.txt',
                args: ['benutzer.txt'],
                expectStdout: 'lena (Lena Berg): /bin/bash\ntom (Tom Kraus): /bin/zsh\nsam (Sam Yilmaz): /bin/bash\nmia (Mia Roth): /bin/bash',
              },
              { name: 'klein.txt', args: ['klein.txt'], expectStdout: 'lena (Lena Berg): /bin/bash' },
            ],
            requires: [{ pattern: 'IFS=:', message: 'Lies die Felder mit IFS=: read.' }],
            hints: [
              '`while IFS=: read -r name _ uid _ info _ shell; do … done < "$datei"`',
              'Zahlen vergleichst du mit `(( uid >= 1000 ))` oder `[[ $uid -ge 1000 ]]`.',
            ],
            explanation: 'Die Umleitung `< "$datei"` hinter `done` füttert die ganze Schleife. Weil hier keine Pipe im Spiel ist, läuft die Schleife in der aktuellen Shell – Variablen bleiben danach erhalten.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-benutzer-4',
            kind: 'script',
            title: 'Stufe 2: Der Report',
            fileName: 'benutzer.sh',
            prompt: 'Erstelle einen Report:\n\n- `Benutzer gesamt: N` (alle Zeilen)\n- `Echte Benutzer: N` (UID ≥ 1000)\n- `Shells:` und darunter je Shell eine Zeile aus zwei Leerzeichen, Anzahl, Leerzeichen und Shell, z. B. `  4 /bin/bash` – häufigste zuerst',
            setup: { files: { 'benutzer.txt': BENUTZER, 'klein.txt': BENUTZER_KLEIN } },
            starter: '#!/bin/bash\nset -euo pipefail\ndatei="${1:-/etc/passwd}"\n\necho "Benutzer gesamt: $(wc -l < "$datei")"\n# echte Benutzer zählen\n# Shells zählen\n',
            solution: "#!/bin/bash\nset -euo pipefail\ndatei=\"${1:-/etc/passwd}\"\n\necho \"Benutzer gesamt: $(wc -l < \"$datei\")\"\n\nechte=0\nwhile IFS=: read -r _ _ uid _; do\n  if (( uid >= 1000 )); then\n    echte=$((echte + 1))\n  fi\ndone < \"$datei\"\necho \"Echte Benutzer: $echte\"\n\necho \"Shells:\"\ncut -d: -f7 \"$datei\" | sort | uniq -c | sort -rn | while read -r anzahl shell; do\n  printf '  %d %s\\n' \"$anzahl\" \"$shell\"\ndone\n",
            tests: [
              {
                name: 'benutzer.txt',
                args: ['benutzer.txt'],
                expectStdout: 'Benutzer gesamt: 8\nEchte Benutzer: 4\nShells:\n  4 /bin/bash\n  3 /usr/sbin/nologin\n  1 /bin/zsh',
              },
              {
                name: 'klein.txt',
                args: ['klein.txt'],
                expectStdout: 'Benutzer gesamt: 3\nEchte Benutzer: 1\nShells:\n  2 /bin/bash\n  1 /usr/sbin/nologin',
              },
            ],
            hints: [
              'Zähler in einer `while … done < "$datei"`-Schleife bleiben erhalten – anders als in einer Pipe.',
              "Shells: `cut -d: -f7 \"$datei\" | sort | uniq -c | sort -rn`, dann mit `while read -r anzahl shell` und `printf '  %d %s\\n'` formatieren.",
            ],
            explanation: 'Hier siehst du beide Schleifenformen nebeneinander: `done < datei` für den Zähler, der danach noch gebraucht wird, und eine Pipe-Schleife nur für die Ausgabe. `read -r _ _ uid _` steckt den Rest der Zeile ins letzte `_`.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u08-l8',
      title: 'Praxis: Dienst-Werkzeug und Zeitsteuerung',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '⌨️', title: 'Aufruf', text: 'dienst.sh -n web start' },
            { icon: '🎛️', title: 'getopts', text: 'Optionen -v, -n NAME' },
            { icon: '🔀', title: 'case "$1"', text: 'start | stop | status' },
            { icon: '🚦', title: 'Exit-Code', text: '0 läuft, 3 gestoppt, 2 falsch bedient' },
          ],
        },
        {
          type: 'text',
          md: 'Viele Linux-Werkzeuge folgen dem Muster `werkzeug [OPTIONEN] BEFEHL`. Hier baust du ein kleines Dienst-Werkzeug. Statt eines echten Prozesses merkt es sich den Zustand in einer **Statusdatei**: Gibt es sie, „läuft“ der Dienst.',
        },
        {
          type: 'table',
          head: ['Aufruf', 'Wirkung', 'Exit-Code'],
          rows: [
            ['`dienst.sh start`', 'legt `dienst.status` an', '0'],
            ['`dienst.sh stop`', 'löscht `dienst.status`', '0'],
            ['`dienst.sh status`', '„läuft“ oder „ist gestoppt“', '0 bzw. 3'],
            ['`dienst.sh` (anderes)', 'Verwendung auf stderr', '2'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-dienst-1',
            kind: 'script',
            title: 'Stufe 1: start, stop, status',
            fileName: 'dienst.sh',
            prompt: 'Ergänze `stop`, `status` und den Fall „alles andere“:\n\n- `stop`: Statusdatei löschen (auch wenn sie fehlt), `Dienst gestoppt`.\n- `status`: `Dienst läuft` (Exit 0) oder `Dienst ist gestoppt` (Exit 3).\n- sonst: `Verwendung: dienst.sh {start|stop|status}` auf stderr, Exit-Code 2.',
            starter: '#!/bin/bash\nset -euo pipefail\n\nstatusdatei="dienst.status"\n\n# stop, status und alles andere fehlen noch\ncase "${1:-}" in\n  start)\n    echo "laeuft" > "$statusdatei"\n    echo "Dienst gestartet"\n    ;;\nesac\n',
            solution: DIENST_1,
            tests: [
              { name: 'start', args: ['start'], expectStdout: 'Dienst gestartet', expectFiles: [{ path: 'dienst.status', exists: true }] },
              { name: 'status (läuft)', args: ['status'], setup: { files: { 'dienst.status': 'laeuft\n' } }, expectStdout: 'Dienst läuft', expectExit: 0 },
              { name: 'status (gestoppt)', args: ['status'], expectStdout: 'Dienst ist gestoppt', expectExit: 3 },
              { name: 'stop', args: ['stop'], setup: { files: { 'dienst.status': 'laeuft\n' } }, expectStdout: 'Dienst gestoppt', expectFiles: [{ path: 'dienst.status', exists: false }] },
              { name: 'stop ohne Statusdatei', args: ['stop'], expectStdout: 'Dienst gestoppt', expectExit: 0 },
              { name: 'Unbekannter Befehl', args: ['neustart'], expectExit: 2, expectStderrContains: ['Verwendung'] },
              { name: 'Kein Befehl', expectExit: 2, expectStderrContains: ['Verwendung'] },
            ],
            requires: [{ pattern: 'case', message: 'Benutze case.' }],
            hints: [
              '`rm -f` meldet keinen Fehler, wenn die Datei fehlt – wichtig wegen `set -e`.',
              'Der Fall `*)` steht als letzter und fängt alles ab, auch einen leeren Aufruf.',
            ],
            explanation: 'Exit-Code 3 für „gestoppt“ ist eine verbreitete Konvention bei Dienst-Skripten. So kann ein anderes Skript mit `if dienst.sh status; then …` fragen, ohne die Ausgabe zu lesen.',
          },
        },
        {
          type: 'anatomy',
          title: 'Optionen mit getopts',
          parts: [
            { label: 'Schleife', color: 'blue', code: 'while getopts "vn:" opt; do\n', note: 'getopts liest eine Option pro Durchlauf. "vn:" erlaubt -v und -n; der Doppelpunkt heißt: -n braucht einen Wert' },
            { label: 'Auswertung', color: 'purple', code: '  case "$opt" in\n    v) ausfuehrlich=1 ;;\n    n) name="$OPTARG" ;;\n', note: 'Der Wert von -n steht in $OPTARG' },
            { label: 'Unbekannt', color: 'red', code: '    *) echo "Verwendung: …" >&2; exit 2 ;;\n  esac\ndone\n', note: 'Bei einer unbekannten Option liefert getopts ein ?' },
            { label: 'Aufräumen', color: 'green', code: 'shift $((OPTIND - 1))', note: 'Optionen entfernen – danach steht der Befehl in $1' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-getopts-1',
            kind: 'predict',
            title: 'Was getopts übrig lässt',
            prompt:
              '`OPTIND` ist die Nummer des nächsten Arguments, das getopts lesen würde. Das Skript wird mit `bash skript.sh -v -n Ada start` aufgerufen. Was gibt es aus?',
            args: ['-v', '-n', 'Ada', 'start'],
            code: `v=0
name="Welt"
while getopts "vn:" opt; do
  case "$opt" in
    v) v=1 ;;
    n) name="$OPTARG" ;;
  esac
done
shift $((OPTIND - 1))
echo "v=$v name=$name befehl=$1"`,
            options: [
              'v=1 name=Ada befehl=start',
              'v=1 name=Welt befehl=start',
              'v=1 name=Ada befehl=-v',
              'v=1 name=Ada befehl=Ada',
            ],
            expected: 'v=1 name=Ada befehl=start',
            hints: [
              'Der Doppelpunkt in `"vn:"` heißt: Das Wort nach `-n` ist der Wert – getopts legt ihn in `$OPTARG`.',
              'Nach der Schleife zeigt `OPTIND` auf `start`, das 4. Argument. `shift 3` entfernt `-v`, `-n` und `Ada`.',
            ],
            explanation:
              'getopts liest `-v` und dann `-n` samt Wert `Ada` (in `$OPTARG`). Bei `start` hört es auf, weil das keine Option ist; `OPTIND` ist dann 4. `shift $((OPTIND - 1))` entfernt die drei Optionswörter, sodass `start` in `$1` steht. Ohne das `shift` wäre `$1` noch `-v`; wer nur die zwei Optionen zählt und `shift 2` rechnet, landet bei `Ada`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-dienst-2',
            kind: 'script',
            title: 'Stufe 2: Optionen mit getopts',
            fileName: 'dienst.sh',
            prompt: 'Werte vor dem Befehl zwei Optionen mit `getopts` aus:\n\n- `-n NAME`: Name des Dienstes (Standard `dienst`). Die Statusdatei heißt `NAME.status`.\n- `-v`: vor der eigentlichen Ausgabe `[info] Statusdatei: NAME.status` ausgeben.\n- unbekannte Option: Verwendung auf stderr, Exit-Code 2.',
            starter: DIENST_2_START,
            solution: DIENST_2,
            tests: [
              { name: '-n web start', args: ['-n', 'web', 'start'], expectStdout: 'Dienst web gestartet', expectFiles: [{ path: 'web.status', exists: true }] },
              { name: '-v start', args: ['-v', 'start'], expectStdout: '[info] Statusdatei: dienst.status\nDienst dienst gestartet' },
              { name: '-v -n db status', args: ['-v', '-n', 'db', 'status'], setup: { files: { 'db.status': 'laeuft\n' } }, expectStdout: '[info] Statusdatei: db.status\nDienst db läuft', expectExit: 0 },
              { name: 'ohne Optionen', args: ['status'], expectStdout: 'Dienst dienst ist gestoppt', expectExit: 3 },
              { name: 'unbekannte Option', args: ['-x', 'start'], expectExit: 2, expectStderrContains: ['Verwendung'] },
            ],
            requires: [{ pattern: 'getopts', message: 'Benutze getopts.' }],
            hints: [
              'Die Schleife: `while getopts "vn:" opt; do case "$opt" in … esac; done`',
              'Danach `shift $((OPTIND - 1))`, damit der Befehl wieder in `$1` steht.',
              'Die Zeile `statusdatei="$name.status"` muss **nach** der getopts-Schleife stehen.',
            ],
            explanation: '`OPTIND` zeigt auf das erste Argument nach den Optionen. Wer `shift` vergisst, landet mit `-n` im `case` und bekommt die Verwendung. getopts meldet unbekannte Optionen zusätzlich selbst auf stderr.',
          },
        },
        { type: 'heading', text: 'Zeitsteuerung mit cron' },
        {
          type: 'text',
          md: '**cron** ist ein Hintergrunddienst, der Befehle zu festen Zeiten startet – etwa jede Nacht das Backup. Jeder Benutzer hat eine eigene Tabelle, die **crontab**. Du bearbeitest sie mit `crontab -e` und zeigst sie mit `crontab -l` an. Im Labor läuft kein cron; die Syntax lernst du trotzdem hier.',
        },
        {
          type: 'table',
          head: ['Feld', 'Bereich', 'Beispiel'],
          rows: [
            ['Minute', '0–59', '`30`'],
            ['Stunde', '0–23', '`2`'],
            ['Tag im Monat', '1–31', '`*` = jeder'],
            ['Monat', '1–12', '`*`'],
            ['Wochentag', '0–7 (0 und 7 = Sonntag)', '`1-5` = Mo–Fr'],
            ['Befehl', 'absoluter Pfad', '`/home/lernende/bin/backup.sh`'],
          ],
        },
        {
          type: 'code',
          title: 'Beispiele für crontab-Zeilen',
          code: '# Min Std Tag Mon WT  Befehl\n30 2 * * *    /home/lernende/bin/backup.sh >> /home/lernende/backup.log 2>&1\n*/15 * * * *  /home/lernende/bin/pruefe-dienst.sh\n0 8 * * 1-5   /home/lernende/bin/report.sh /var/log/app.log',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Drei Regeln für cron-Jobs',
          md: '- Immer **absolute Pfade**: cron startet mit einem sehr kurzen `PATH` und im Heimatverzeichnis.\n- Ausgabe mit `>> datei 2>&1` protokollieren, sonst siehst du Fehler nie.\n- Das Skript erst von Hand testen, dann einplanen.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-cron-1',
            kind: 'match',
            title: 'Zeitpläne lesen',
            prompt: 'Ordne jeder crontab-Zeitangabe ihre Bedeutung zu.',
            pairs: [
              { left: '0 3 * * *', right: 'täglich um 03:00' },
              { left: '*/15 * * * *', right: 'alle 15 Minuten' },
              { left: '30 8 * * 1-5', right: 'montags bis freitags um 08:30' },
              { left: '0 0 1 * *', right: 'am 1. jedes Monats um Mitternacht' },
              { left: '0 18 * * 0', right: 'sonntags um 18:00' },
            ],
            hints: ['Reihenfolge der Felder: Minute, Stunde, Tag, Monat, Wochentag.'],
            explanation: '`*` bedeutet „jeder Wert“, `*/15` „jeder 15. Wert“, `1-5` einen Bereich. Die Minute steht zuerst – ein häufiger Stolperstein.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-cron-2',
            kind: 'fill',
            title: 'Nächtliches Backup einplanen',
            prompt: 'Das Backup soll **jeden Tag um 02:30** laufen. stdout und stderr sollen an `backup.log` angehängt werden.',
            code: '{{30}} {{2|02}} * * * /home/lernende/bin/backup.sh {{>>}} /home/lernende/backup.log {{2>&1}}',
            hints: ['Erst die Minute, dann die Stunde.', 'Anhängen statt überschreiben – und stderr auf stdout kopieren.'],
            explanation: 'Mit `>>` wächst das Protokoll von Lauf zu Lauf, `2>&1` sammelt auch die Fehlermeldungen. Die Reihenfolge-Regel aus Einheit 7 gilt auch hier.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u08-cron-3',
            kind: 'quiz',
            title: 'Läuft von Hand, aber nicht per cron',
            prompt: 'Ein Skript ruft `report.sh` ohne Pfad auf. Im Terminal klappt das, als cron-Job meldet es `report.sh: command not found`. Was ist die wahrscheinlichste Ursache?',
            options: [
              'cron startet mit einem sehr kurzen PATH, in dem dein bin-Ordner fehlt.',
              'cron kann keine Bash-Skripte ausführen.',
              'Das Skript braucht unter cron die Endung .cron.',
              'cron führt Befehle nur als root aus.',
            ],
            answer: 0,
            hints: ['Woher weiß die Shell, wo ein Befehl ohne Pfad liegt?'],
            explanation: 'cron lädt deine `.bashrc` nicht und setzt nur einen minimalen `PATH`. Mit absoluten Pfaden oder einer eigenen `PATH=`-Zeile am Anfang der crontab bist du auf der sicheren Seite.',
          },
        },
      ],
    },
  ],
};
