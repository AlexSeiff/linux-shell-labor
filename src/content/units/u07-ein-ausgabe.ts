import type { Unit } from '../types';

const ACCESS_LOG = `192.168.1.10 - - [15/Dec/2026:10:00:01 +0100] "GET /index.html HTTP/1.1" 200 5120
10.0.0.5 - - [15/Dec/2026:10:00:04 +0100] "GET /login HTTP/1.1" 401 310
192.168.1.10 - - [15/Dec/2026:10:00:09 +0100] "POST /login HTTP/1.1" 200 812
172.16.0.3 - - [15/Dec/2026:10:01:13 +0100] "GET /admin HTTP/1.1" 403 290
10.0.0.5 - - [15/Dec/2026:10:01:20 +0100] "GET /login HTTP/1.1" 401 310
192.168.1.10 - - [15/Dec/2026:10:02:02 +0100] "GET /bilder/logo.png HTTP/1.1" 200 20480
10.0.0.7 - - [15/Dec/2026:10:02:45 +0100] "GET /gibtsnicht HTTP/1.1" 404 199
10.0.0.5 - - [15/Dec/2026:10:03:01 +0100] "GET /login HTTP/1.1" 401 310
172.16.0.3 - - [15/Dec/2026:10:03:30 +0100] "GET /index.html HTTP/1.1" 200 5120
192.168.1.10 - - [15/Dec/2026:10:04:10 +0100] "GET /kontakt HTTP/1.1" 500 0
`;

const APP_LOG = `2026-12-15 08:00:01 INFO server: Dienst gestartet
2026-12-15 08:00:02 INFO db: Verbindung hergestellt
2026-12-15 08:05:13 WARN db: Antwort langsam (1200 ms)
2026-12-15 08:07:44 ERROR auth: Anmeldung fehlgeschlagen (max)
2026-12-15 08:07:59 error auth: Token abgelaufen
2026-12-15 08:10:00 INFO cron: Backup gestartet
2026-12-15 08:12:30 ERROR db: Verbindung verloren
2026-12-15 08:12:31 WARN server: Neuer Verbindungsversuch
`;

const OBST = 'Banane\nApfel\nBanane\nKirsche\nApfel\nBanane\n';
const BESUCHER = 'Tim\nAnna\nTim\nEla\nAnna\nTim\nBo\n';
const PUNKTE = 'Mia;87\nOle;92\nBen;78\nLea;100\nTom;9\n';
const KUNDEN = '101,Anna,Berlin\n102,Jonas,Hamburg\n103,Selin,Berlin\n104,Paul,Leipzig\n';
const CONFIG = 'host=localhost\nbackup_host=localhost\nport=5432\n# localhost nur zum Testen\n';

export const unit: Unit = {
  id: 'u07',
  number: 7,
  title: 'Ein-/Ausgabe & Textwerkzeuge',
  subtitle: 'Umleitungen, Pipes und die Werkzeuge grep, sort, uniq, cut, sed, awk & Co.',
  icon: '🔀',
  color: 'red',
  minutes: 110,
  lessons: [
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u07-l1',
      title: 'Drei Datenströme und Umleitungen',
      blocks: [
        { type: 'diagram', name: 'streams', caption: 'Jedes Programm hat drei Kanäle: einen Eingang und zwei Ausgänge.' },
        {
          type: 'text',
          md: 'Ein laufendes Programm heißt **Prozess**. Jeder Prozess bekommt drei **Datenströme** mit: **stdin** liest Eingaben, **stdout** schreibt normale Ausgaben, **stderr** schreibt Fehlermeldungen. Ohne weitere Angaben hängen alle drei am Terminal – darum siehst du Ausgaben und Fehler gemischt.',
        },
        {
          type: 'table',
          head: ['Kanal', 'Nummer', 'Standardziel', 'Beispiel'],
          rows: [
            ['stdin', '`0`', 'Tastatur', '`read name` liest von hier'],
            ['stdout', '`1`', 'Terminal', '`echo "Hallo"` schreibt hierhin'],
            ['stderr', '`2`', 'Terminal', '`ls gibtsnicht` meldet hier den Fehler'],
          ],
        },
        {
          type: 'text',
          md: 'Mit einer **Umleitung** verbindest du einen Kanal mit einer Datei statt mit dem Terminal. Die Nummer vor dem Pfeil sagt, welcher Kanal gemeint ist. Fehlt sie, gilt bei `>` der Kanal 1 und bei `<` der Kanal 0.',
        },
        { type: 'diagram', name: 'redirects', caption: 'Pfeile zeigen, wohin die Daten fließen.' },
        {
          type: 'table',
          head: ['Schreibweise', 'Bedeutung'],
          rows: [
            ['`befehl > datei`', 'stdout in die Datei schreiben, alter Inhalt wird **überschrieben**'],
            ['`befehl >> datei`', 'stdout **anhängen**, alter Inhalt bleibt'],
            ['`befehl < datei`', 'stdin aus der Datei lesen'],
            ['`befehl 2> datei`', 'nur stderr in die Datei'],
            ['`befehl > datei 2>&1`', 'stdout in die Datei, danach stderr dorthin, wo stdout hinzeigt'],
            ['`befehl &> datei`', 'Kurzform von Bash für „beides in die Datei“'],
            ['`befehl 2> /dev/null`', 'Fehler wegwerfen – `/dev/null` schluckt alles'],
          ],
        },
        {
          type: 'compare',
          items: [
            { label: 'Überschreiben', code: 'echo "neu" > notiz.txt', tone: 'warn', md: '`>` leert die Datei zuerst. Was vorher drinstand, ist weg – ohne Nachfrage.' },
            { label: 'Anhängen', code: 'echo "neu" >> notiz.txt', tone: 'ok', md: '`>>` schreibt ans Ende. Ideal für Protokolle, die wachsen sollen.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: '> und >> im Vergleich',
          steps: [
            { cmd: 'echo "Zeile 1" > notiz.txt' },
            { cmd: 'echo "Zeile 2" >> notiz.txt' },
            { cmd: 'cat notiz.txt', out: 'Zeile 1\nZeile 2' },
            { cmd: 'echo "neu" > notiz.txt' },
            { cmd: 'cat notiz.txt', out: 'neu' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-umleitung-1',
            kind: 'quiz',
            title: 'Welcher Kanal ist das?',
            prompt: 'Über welchen Kanal schreibt ein Programm seine **Fehlermeldungen**?',
            options: ['stdin (0)', 'stdout (1)', 'stderr (2)', 'stdlog (3)'],
            answer: 2,
            hints: ['Fehler haben einen eigenen Ausgang, damit man sie getrennt umleiten kann.'],
            explanation: 'Fehlermeldungen gehen auf **stderr** mit der Nummer 2. Weil stdout und stderr getrennt sind, kannst du Ergebnisse in eine Datei schreiben und trotzdem Fehler im Terminal sehen. Einen Kanal „stdlog“ gibt es nicht.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-umleitung-2',
            kind: 'terminal',
            title: 'Eine Liste anlegen',
            prompt: 'Lege `liste.txt` an. In der ersten Zeile soll `Einkaufsliste` stehen, danach `Milch` und dann `Brot` – jeweils in einer eigenen Zeile.',
            hints: [
              'Die erste Zeile erzeugst du mit `>`, alle weiteren hängst du an.',
              '`echo "Einkaufsliste" > liste.txt`, dann zweimal `echo … >> liste.txt`.',
            ],
            solution: ['echo "Einkaufsliste" > liste.txt', 'echo "Milch" >> liste.txt', 'echo "Brot" >> liste.txt'],
            checks: [{ label: 'liste.txt enthält genau die drei Zeilen', type: 'fileEquals', path: 'liste.txt', text: 'Einkaufsliste\nMilch\nBrot\n' }],
            explanation: '`>` legt die Datei neu an (oder leert sie), `>>` hängt an. Hättest du für jede Zeile `>` benutzt, stünde am Ende nur noch `Brot` in der Datei.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-umleitung-3',
            kind: 'predict',
            title: 'Was steht in der Datei?',
            prompt: 'Was gibt der letzte Befehl aus?',
            code: 'echo eins > f.txt\necho zwei > f.txt\necho drei >> f.txt\ncat f.txt',
            expected: 'zwei\ndrei',
            options: ['eins\nzwei\ndrei', 'zwei\ndrei', 'drei', 'eins\ndrei'],
            hints: ['Jedes `>` beginnt die Datei von vorn.'],
            explanation: 'Zeile 2 überschreibt `eins` mit `zwei`. Zeile 3 hängt `drei` an. Übrig bleiben also `zwei` und `drei`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-umleitung-4',
            kind: 'terminal',
            title: 'Eingabe aus einer Datei',
            prompt: 'In `namen.txt` stehen Namen durcheinander. Sortiere sie mit `sort` (gibt Zeilen alphabetisch sortiert aus), wobei `sort` die Datei über **stdin** (`<`) bekommt. Schreibe das Ergebnis nach `sortiert.txt`.',
            setup: { files: { 'namen.txt': 'Zoe\nAli\nMax\nBea\n' } },
            hints: [
              'Du brauchst zwei Umleitungen in einem Befehl: eine für die Eingabe, eine für die Ausgabe.',
              '`sort < namen.txt > sortiert.txt`',
            ],
            solution: ['sort < namen.txt > sortiert.txt'],
            checks: [
              { label: 'Eingabe mit < umgeleitet', type: 'commandUsed', pattern: '<\\s*namen\\.txt' },
              { label: 'sortiert.txt ist alphabetisch sortiert', type: 'fileEquals', path: 'sortiert.txt', text: 'Ali\nBea\nMax\nZoe\n' },
            ],
            explanation: 'Mit `<` öffnet die Shell die Datei und hängt sie an stdin. `sort` merkt davon nichts – es liest einfach seine Eingabe. Ein- und Ausgabeumleitung lassen sich beliebig kombinieren.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u07-l2',
      title: 'Fehler umleiten und die Reihenfolge-Falle',
      blocks: [
        {
          type: 'compare',
          items: [
            { label: 'Fehler in Datei', code: 'ls daten fehlt 2> fehler.log', tone: 'info', md: 'Normale Ausgabe im Terminal, Fehler in `fehler.log`.' },
            { label: 'Fehler wegwerfen', code: 'ls daten fehlt 2> /dev/null', tone: 'neutral', md: '`/dev/null` ist der Papierkorb des Systems. Alles, was hineingeht, verschwindet.' },
            { label: 'Alles in eine Datei', code: 'ls daten fehlt &> alles.log', tone: 'ok', md: 'Bash-Kurzform. Gleichbedeutend mit `> alles.log 2>&1`.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'stdout und stderr trennen',
          steps: [
            { cmd: 'echo "Inhalt" > notiz.txt' },
            { cmd: 'ls notiz.txt gibtsnicht', out: "ls: cannot access 'gibtsnicht': No such file or directory\nnotiz.txt" },
            { cmd: 'ls notiz.txt gibtsnicht 2> fehler.txt', out: 'notiz.txt' },
            { cmd: 'cat fehler.txt', out: "ls: cannot access 'gibtsnicht': No such file or directory" },
            { cmd: 'ls notiz.txt gibtsnicht > alles.txt 2>&1' },
            { cmd: 'cat alles.txt', out: "ls: cannot access 'gibtsnicht': No such file or directory\nnotiz.txt" },
          ],
        },
        { type: 'heading', text: 'Warum die Reihenfolge zählt' },
        {
          type: 'text',
          md: '`2>&1` bedeutet: „Kanal 2 soll dorthin zeigen, wohin Kanal 1 **gerade jetzt** zeigt.“ Die Shell arbeitet Umleitungen strikt von links nach rechts ab. Darum ist es ein Unterschied, ob `2>&1` vor oder nach `> datei` steht.',
        },
        {
          type: 'flow',
          steps: [
            { icon: '1️⃣', title: '> log.txt', text: 'stdout zeigt jetzt auf log.txt' },
            { icon: '2️⃣', title: '2>&1', text: 'stderr kopiert das Ziel von stdout: log.txt' },
            { icon: '✅', title: 'Ergebnis', text: 'Beides landet in log.txt' },
          ],
        },
        {
          type: 'table',
          head: ['Befehl', 'nach Schritt 1', 'nach Schritt 2', 'Ergebnis'],
          rows: [
            ['`cmd > log.txt 2>&1`', '1 → log.txt, 2 → Terminal', '1 → log.txt, 2 → log.txt', 'beides in der Datei'],
            ['`cmd 2>&1 > log.txt`', '1 → Terminal, 2 → Terminal', '1 → log.txt, 2 → Terminal', 'Fehler bleiben im Terminal'],
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Merksatz',
          md: 'Erst das Ziel, dann die Kopie: `> datei 2>&1`. Wer `2>&1 > datei` schreibt, kopiert das alte Ziel (das Terminal) – die Fehler landen nicht in der Datei.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-stderr-1',
            kind: 'quiz',
            title: 'Alles in eine Datei',
            prompt: 'Welcher Befehl schreibt stdout **und** stderr von `cmd` nach `alles.log`?',
            options: ['cmd 2>&1 > alles.log', 'cmd > alles.log 2>&1', 'cmd > alles.log 2>1', 'cmd 2> alles.log'],
            answer: 1,
            hints: ['Umleitungen werden von links nach rechts ausgewertet.', 'stderr soll das Ziel von stdout kopieren – also muss stdout schon auf die Datei zeigen.'],
            explanation: 'Erst `> alles.log`, dann `2>&1`. Bei `2>&1 > alles.log` zeigt stderr weiter aufs Terminal. `2>1` (ohne `&`) schreibt die Fehler in eine Datei namens `1`. `2> alles.log` leitet nur stderr um.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-stderr-2',
            kind: 'terminal',
            title: 'Fehler protokollieren',
            prompt: 'Führe `ls daten.txt fehlt.txt` aus. Die normale Ausgabe soll im Terminal erscheinen, die Fehlermeldung soll in `fehler.log` landen.',
            setup: { files: { 'daten.txt': 'Messwerte\n' } },
            hints: ['Nur Kanal 2 soll umgeleitet werden.', '`ls daten.txt fehlt.txt 2> fehler.log`'],
            solution: ['ls daten.txt fehlt.txt 2> fehler.log'],
            checks: [
              { label: 'daten.txt erscheint im Terminal', type: 'outputContains', text: 'daten.txt' },
              { label: 'stderr mit 2> umgeleitet', type: 'commandUsed', pattern: '2>\\s*fehler\\.log' },
              { label: 'fehler.log nennt fehlt.txt', type: 'fileContains', path: 'fehler.log', text: 'fehlt.txt' },
            ],
            explanation: '`2>` greift nur auf stderr zu. stdout bleibt unverändert am Terminal. So trennst du Ergebnisse von Problemen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-stderr-3',
            kind: 'terminal',
            title: 'Fehler verschlucken',
            prompt: 'Hänge `a.txt`, `fehlt.txt` und `b.txt` mit `cat` hintereinander und speichere das Ergebnis in `zusammen.txt`. Die Fehlermeldung zu `fehlt.txt` soll nirgends erscheinen.',
            setup: { files: { 'a.txt': 'A\n', 'b.txt': 'B\n' } },
            hints: ['stdout geht in die Datei, stderr in den Papierkorb des Systems.', '`cat a.txt fehlt.txt b.txt > zusammen.txt 2> /dev/null`'],
            solution: ['cat a.txt fehlt.txt b.txt > zusammen.txt 2> /dev/null'],
            checks: [
              { label: 'Fehler nach /dev/null', type: 'commandUsed', pattern: '2>\\s*/dev/null' },
              { label: 'zusammen.txt enthält A und B', type: 'fileEquals', path: 'zusammen.txt', text: 'A\nB\n' },
            ],
            explanation: '`cat` meldet die fehlende Datei, macht aber mit `b.txt` weiter. Mit `2> /dev/null` verschwindet die Meldung. Vorsicht: Fehler wegzuwerfen ist nur sinnvoll, wenn du sie wirklich erwartest.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-stderr-4',
            kind: 'predict',
            title: 'Die Reihenfolge-Falle',
            prompt: 'Die Funktion schreibt eine Zeile auf stdout und eine auf stderr. Was erscheint insgesamt im Terminal?',
            code: 'melde() {\n  echo "Start"\n  echo "Achtung" >&2\n}\nmelde 2>&1 > log.txt\necho "---"\ncat log.txt',
            expected: 'Achtung\n---\nStart',
            options: ['---\nStart\nAchtung', 'Achtung\n---\nStart', '---\nStart', 'Start\nAchtung\n---'],
            hints: ['Zu dem Zeitpunkt, an dem `2>&1` ausgewertet wird, zeigt stdout noch aufs Terminal.'],
            explanation: '`2>&1` kopiert das damalige Ziel von stdout – das Terminal. Erst danach wird stdout auf `log.txt` gelenkt. Also erscheint `Achtung` sofort, und in `log.txt` steht nur `Start`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-stderr-5',
            kind: 'fill',
            title: 'Umleitungen ergänzen',
            prompt: 'Ergänze die Lücken so, dass die Kommentare stimmen.',
            code: '# stdout und stderr in protokoll.txt\nls daten.txt fehlt.txt {{>|1>}} protokoll.txt {{2>&1}}\n# nur Fehler wegwerfen\nls daten.txt fehlt.txt 2> {{/dev/null}}',
            hints: ['Erst stdout umleiten, dann stderr auf stdout kopieren.', 'Der Papierkorb des Systems heißt `/dev/null`.'],
            explanation: '`> protokoll.txt 2>&1` sammelt beide Kanäle in einer Datei. `2> /dev/null` wirft nur die Fehler weg.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u07-l3',
      title: 'Pipes und grep',
      blocks: [
        { type: 'diagram', name: 'pipe', caption: 'Die Pipe | verbindet stdout des linken mit stdin des rechten Befehls.' },
        {
          type: 'text',
          md: 'Eine **Pipe** `|` schickt die Ausgabe eines Befehls direkt als Eingabe in den nächsten. Es entsteht keine Zwischendatei. So baust du aus kleinen Werkzeugen eine **Kette** (Pipeline), in der jedes Glied genau eine Aufgabe erledigt.',
        },
        {
          type: 'pipeline',
          input: { label: 'access.log', text: ACCESS_LOG },
          stages: [
            { cmd: "grep ' 401 ' access.log", note: 'nur Zeilen mit Status 401 (nicht angemeldet)', out: '10.0.0.5 - - [15/Dec/2026:10:00:04 +0100] "GET /login HTTP/1.1" 401 310\n10.0.0.5 - - [15/Dec/2026:10:01:20 +0100] "GET /login HTTP/1.1" 401 310\n10.0.0.5 - - [15/Dec/2026:10:03:01 +0100] "GET /login HTTP/1.1" 401 310' },
            { cmd: "cut -d' ' -f1", note: 'nur das erste Feld: die IP-Adresse', out: '10.0.0.5\n10.0.0.5\n10.0.0.5' },
            { cmd: 'wc -l', note: 'Zeilen zählen', out: '3' },
          ],
        },
        {
          type: 'text',
          md: '`grep` ist der Filter: Er gibt nur die Zeilen aus, die ein **Muster** enthalten. Das Muster ist ein **regulärer Ausdruck**: ein Suchtext, in dem manche Zeichen eine Sonderbedeutung haben. Im einfachsten Fall ist es ein Wort. `^` steht für den Zeilenanfang, `$` für das Zeilenende: `grep \'^2026\'` findet nur Zeilen, die mit `2026` beginnen.',
        },
        {
          type: 'table',
          head: ['Option', 'Wirkung', 'Beispiel'],
          rows: [
            ['`-i`', 'Groß-/Kleinschreibung ignorieren', '`grep -i error app.log`'],
            ['`-v`', 'umkehren: Zeilen **ohne** Treffer', '`grep -v INFO app.log`'],
            ['`-c`', 'nur die Anzahl der Trefferzeilen', '`grep -c ERROR app.log`'],
            ['`-n`', 'Zeilennummer voranstellen', '`grep -n WARN app.log`'],
            ['`-E`', 'erweiterte Ausdrücke, z. B. `A|B` für „A oder B“', "`grep -E 'WARN|ERROR' app.log`"],
          ],
        },
        {
          type: 'terminalDemo',
          title: 'grep auf app.log',
          setup: { files: { 'app.log': APP_LOG } },
          steps: [
            { cmd: 'grep -c ERROR app.log', out: '2' },
            { cmd: 'grep -ic error app.log', out: '3' },
            { cmd: 'grep -n WARN app.log', out: '3:2026-12-15 08:05:13 WARN db: Antwort langsam (1200 ms)\n8:2026-12-15 08:12:31 WARN server: Neuer Verbindungsversuch' },
            { cmd: "grep -E 'WARN|ERROR' app.log | wc -l", out: '4' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-grep-1',
            kind: 'terminal',
            title: 'Alle Fehler finden',
            prompt: 'In `app.log` steht `ERROR` mal groß, mal klein. Speichere **alle** Fehlerzeilen – egal wie geschrieben – in `fehler.txt`.',
            setup: { files: { 'app.log': APP_LOG } },
            hints: ['grep hat eine Option, die Groß- und Kleinschreibung gleich behandelt.', '`grep -i error app.log > fehler.txt`'],
            solution: ['grep -i error app.log > fehler.txt'],
            checks: [
              { label: 'grep mit -i benutzt', type: 'commandUsed', pattern: 'grep\\s(.*\\s)?(-\\w*i\\w*|--ignore-case)(\\s|$)' },
              { label: 'fehler.txt enthält die drei Fehlerzeilen', type: 'fileEquals', path: 'fehler.txt', text: '2026-12-15 08:07:44 ERROR auth: Anmeldung fehlgeschlagen (max)\n2026-12-15 08:07:59 error auth: Token abgelaufen\n2026-12-15 08:12:30 ERROR db: Verbindung verloren\n' },
            ],
            explanation: 'Ohne `-i` hättest du die Zeile mit `error` verpasst. In echten Logs ist die Schreibweise oft uneinheitlich – `-i` ist dort fast immer eine gute Idee.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-grep-2',
            kind: 'predict',
            title: 'Zwei Filter hintereinander',
            prompt: 'Welche Zahl gibt die Pipeline aus?',
            setup: { files: { 'app.log': APP_LOG } },
            code: 'grep -v INFO app.log | grep -c db',
            expected: '2',
            hints: ['Erst fallen alle INFO-Zeilen weg. Zähle danach die Zeilen, in denen `db` vorkommt.'],
            explanation: 'Ohne INFO bleiben fünf Zeilen übrig. Davon enthalten zwei `db`: die WARN-Zeile mit der langsamen Antwort und die ERROR-Zeile mit der verlorenen Verbindung. Die INFO-Zeile mit `db` wurde vorher schon ausgefiltert.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-grep-3',
            kind: 'multi',
            title: 'Warnungen und Fehler zählen',
            prompt: 'Welche Befehle geben die Anzahl der Zeilen mit `WARN` **oder** `ERROR` (genau so geschrieben) in `app.log` aus? Mehrere Antworten sind richtig.',
            options: [
              "grep -c -E 'WARN|ERROR' app.log",
              "grep -E 'WARN|ERROR' app.log | wc -l",
              "grep -c 'WARN|ERROR' app.log",
              'grep -v INFO app.log | wc -l',
            ],
            answers: [0, 1],
            hints: ['Ohne `-E` ist `|` ein ganz normales Zeichen.', 'Gibt es Zeilen, die weder INFO noch WARN noch ERROR enthalten?'],
            explanation: '`-c` und `| wc -l` zählen beide Trefferzeilen. Ohne `-E` sucht grep wörtlich nach `WARN|ERROR` und findet nichts. `grep -v INFO` zählt auch die Zeile mit kleingeschriebenem `error` mit.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-grep-4',
            kind: 'terminal',
            title: 'Fundstellen mit Zeilennummer',
            prompt: 'Speichere alle Zeilen mit `WARN` aus `app.log` **mit Zeilennummer** in `warnungen.txt`.',
            setup: { files: { 'app.log': APP_LOG } },
            hints: ['Die Option für Zeilennummern ist `-n`.', '`grep -n WARN app.log > warnungen.txt`'],
            solution: ['grep -n WARN app.log > warnungen.txt'],
            checks: [
              { label: 'Erste Warnung mit Nummer 3', type: 'fileContains', path: 'warnungen.txt', text: '3:2026-12-15 08:05:13 WARN' },
              { label: 'Zweite Warnung mit Nummer 8', type: 'fileContains', path: 'warnungen.txt', text: '8:2026-12-15 08:12:31 WARN' },
            ],
            explanation: 'grep stellt die Nummer und einen Doppelpunkt vor jede Trefferzeile. Damit findest du die Stelle in einer langen Datei schnell wieder.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-grep-5',
            kind: 'match',
            title: 'grep-Optionen zuordnen',
            prompt: 'Ordne jeder Option ihre Wirkung zu.',
            pairs: [
              { left: '-i', right: 'Groß-/Kleinschreibung ignorieren' },
              { left: '-v', right: 'Zeilen ohne Treffer ausgeben' },
              { left: '-c', right: 'Trefferzeilen zählen' },
              { left: '-n', right: 'Zeilennummern anzeigen' },
              { left: '-E', right: 'erweiterte Ausdrücke wie A|B' },
            ],
            hints: ['Die Buchstaben stammen von englischen Wörtern: ignore-case, invert, count, number, extended.'],
            explanation: 'Die Optionen lassen sich kombinieren: `grep -ivc info` zählt alle Zeilen, in denen `info` in keiner Schreibweise vorkommt.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u07-l4',
      title: 'Sortieren und zählen: sort, uniq, wc, head, tail',
      blocks: [
        {
          type: 'pipeline',
          input: { label: 'obst.txt', text: OBST },
          stages: [
            { cmd: 'sort obst.txt', note: 'gleiche Zeilen stehen jetzt nebeneinander', out: 'Apfel\nApfel\nBanane\nBanane\nBanane\nKirsche' },
            { cmd: 'uniq -c', note: 'aufeinanderfolgende gleiche Zeilen zusammenfassen und zählen', out: '      2 Apfel\n      3 Banane\n      1 Kirsche' },
            { cmd: 'sort -rn', note: 'nach der Zahl sortieren, größte zuerst', out: '      3 Banane\n      2 Apfel\n      1 Kirsche' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'uniq nur nach sort',
          md: '`uniq` vergleicht nur **benachbarte** Zeilen. Auf unsortierte Daten angewendet, bleiben Duplikate stehen. Darum steht vor `uniq` fast immer `sort`. Die Zahl von `uniq -c` ist rechtsbündig auf sieben Stellen eingerückt.',
        },
        {
          type: 'compare',
          items: [
            { label: 'sort – Text', code: "printf '10\\n9\\n100\\n2\\n' | sort", tone: 'warn', md: 'Vergleicht Zeichen für Zeichen: `10`, `100`, `2`, `9`. Die `1` ist kleiner als die `2`.' },
            { label: 'sort -n – Zahlen', code: "printf '10\\n9\\n100\\n2\\n' | sort -n", tone: 'ok', md: 'Vergleicht den Zahlenwert: `2`, `9`, `10`, `100`.' },
          ],
        },
        {
          type: 'table',
          head: ['Befehl', 'Wirkung'],
          rows: [
            ['`sort -n`', 'numerisch statt alphabetisch'],
            ['`sort -r`', 'umgekehrte Reihenfolge'],
            ['`sort -u`', 'sortieren und Duplikate entfernen'],
            ["`sort -t';' -k2`", 'Felder durch `;` getrennt; sortiert nach dem Text **ab Feld 2 bis zum Zeilenende**'],
            ["`sort -t';' -k2,2n`", 'sortiert nach **genau Feld 2**, numerisch'],
            ['`uniq -c`', 'Duplikate zusammenfassen und zählen'],
            ['`wc -l` / `-w` / `-c`', 'Zeilen / Wörter / Bytes zählen'],
            ['`head -n 3` / `tail -n 3`', 'die ersten / letzten 3 Zeilen'],
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: '-k2 oder -k2,2?',
          md: '`-k2` bedeutet „von Feld 2 bis zum Zeilenende“. Folgen nach Feld 2 noch weitere Felder, zählen sie beim Vergleich mit. `-k2,2` heißt „Feld 2 bis Feld 2“, also genau dieses eine Feld. Ist Feld 2 das letzte Feld, liefern beide dasselbe.',
        },
        {
          type: 'terminalDemo',
          title: 'wc, head und tail',
          setup: { files: { 'obst.txt': OBST } },
          steps: [
            { cmd: 'wc -l obst.txt', out: '6 obst.txt' },
            { cmd: 'wc -l < obst.txt', out: '6' },
            { cmd: 'head -n 2 obst.txt', out: 'Banane\nApfel' },
            { cmd: 'tail -n 1 obst.txt', out: 'Banane' },
          ],
        },
        {
          type: 'text',
          md: 'Liest `wc` aus einer Datei, schreibt es den Dateinamen dazu. Liest es von stdin, kennt es keinen Namen und gibt nur die Zahl aus. In Skripten ist `wc -l < datei` deshalb praktischer.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sort-1',
            kind: 'predict',
            title: 'Sortieren ohne -n',
            prompt: 'Was gibt dieser Befehl aus?',
            code: "printf '10\\n9\\n100\\n2\\n' | sort",
            expected: '10\n100\n2\n9',
            options: ['2\n9\n10\n100', '10\n100\n2\n9', '100\n10\n9\n2', '9\n2\n100\n10'],
            hints: ['Ohne `-n` vergleicht sort Zeichen für Zeichen von links.'],
            explanation: 'Alphabetisch zählt zuerst das erste Zeichen: `1` < `2` < `9`. `10` ist der Anfang von `100`, darum steht das kürzere zuerst. Für Zahlen brauchst du `sort -n`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sort-2',
            kind: 'predict',
            title: 'uniq ohne sort',
            prompt: 'Was gibt `uniq -c` hier aus?',
            code: "printf 'a\\nb\\na\\na\\n' | uniq -c",
            expected: '      1 a\n      1 b\n      2 a',
            options: ['      3 a\n      1 b', '      1 a\n      1 b\n      2 a', '      2 a\n      1 b\n      1 a', '3 a\n1 b'],
            hints: ['uniq fasst nur Zeilen zusammen, die direkt untereinander stehen.'],
            explanation: 'Das erste `a` steht allein, dann kommt `b`, dann zwei `a` hintereinander. uniq sieht also drei Gruppen. Erst `sort | uniq -c` liefert `3 a` und `1 b`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sort-3',
            kind: 'terminal',
            title: 'Rangliste',
            prompt: 'In `punkte.csv` steht pro Zeile `Name;Punkte`. Sortiere nach Punkten, die meisten zuerst, und speichere das Ergebnis in `rangliste.txt`.',
            setup: { files: { 'punkte.csv': PUNKTE } },
            hints: [
              'Du brauchst: Trennzeichen `;` (`-t`), genau Feld 2 (`-k2,2`), numerisch (`-n`), umgekehrt (`-r`).',
              "`sort -t';' -k2,2 -nr punkte.csv > rangliste.txt`",
            ],
            solution: ["sort -t';' -k2,2 -nr punkte.csv > rangliste.txt"],
            checks: [{ label: 'rangliste.txt absteigend nach Punkten', type: 'fileEquals', path: 'rangliste.txt', text: 'Lea;100\nOle;92\nMia;87\nBen;78\nTom;9\n' }],
            explanation: '`-t` legt das Trennzeichen fest, `-k2,2` genau Spalte 2. Weil die Punkte hier das letzte Feld sind, hätte auch `-k2` (Feld 2 bis Zeilenende) gereicht. Ohne `-n` stünde `Tom;9` ganz oben, weil `9` alphabetisch größer ist als `1`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sort-4',
            kind: 'terminal',
            title: 'Gästeliste ohne Doppelte',
            prompt: 'In `besucher.txt` steht jeder Besuch als Name. Erstelle `gaeste.txt`, in der jeder Name genau einmal steht, alphabetisch sortiert.',
            setup: { files: { 'besucher.txt': BESUCHER } },
            hints: ['`sort` hat eine Option, die Duplikate gleich mit entfernt.', '`sort -u besucher.txt > gaeste.txt`'],
            solution: ['sort -u besucher.txt > gaeste.txt'],
            checks: [{ label: 'gaeste.txt enthält jeden Namen einmal', type: 'fileEquals', path: 'gaeste.txt', text: 'Anna\nBo\nEla\nTim\n' }],
            explanation: '`sort -u` entspricht `sort | uniq`. Wenn du keine Anzahl brauchst, ist es die kürzere Schreibweise.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sort-5',
            kind: 'terminal',
            title: 'Wie viele verschiedene?',
            prompt: 'Speichere in `anzahl.txt` nur die Zahl, wie viele **verschiedene** Namen in `besucher.txt` vorkommen – ohne Dateinamen dahinter. Benutze eine Pipeline.',
            setup: { files: { 'besucher.txt': BESUCHER } },
            hints: ['Erst Duplikate entfernen, dann Zeilen zählen.', '`sort -u besucher.txt | wc -l > anzahl.txt`'],
            solution: ['sort -u besucher.txt | wc -l > anzahl.txt'],
            checks: [
              { label: 'Pipe benutzt', type: 'commandUsed', pattern: '\\|\\s*wc' },
              { label: 'anzahl.txt enthält 4', type: 'fileEquals', path: 'anzahl.txt', text: '4\n' },
            ],
            explanation: 'Weil `wc` hier von stdin liest, schreibt es keinen Dateinamen dazu. Ein `wc -l besucher.txt` hätte dagegen alle sieben Besuche gezählt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sort-6',
            kind: 'predict',
            title: 'Ausschnitt aus der Mitte',
            prompt: 'Was gibt diese Pipeline aus? (`seq 10` gibt die Zahlen 1 bis 10 aus, je eine pro Zeile.)',
            code: 'seq 10 | head -n 4 | tail -n 2',
            expected: '3\n4',
            hints: ['`head -n 4` lässt 1 bis 4 übrig. Davon nimmt `tail -n 2` die letzten zwei.'],
            explanation: 'Mit `head` und `tail` hintereinander schneidest du einen Bereich aus der Mitte heraus – hier die Zeilen 3 und 4.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u07-l5',
      title: 'Spalten und Text umbauen: cut, tr, sed, awk',
      blocks: [
        {
          type: 'cards',
          columns: 4,
          items: [
            { icon: '✂️', title: 'cut', md: 'Schneidet **Spalten** aus: `cut -d, -f2` liefert Feld 2, Trenner Komma.' },
            { icon: '🔤', title: 'tr', md: 'Ersetzt oder löscht **einzelne Zeichen**: `tr \'a-z\' \'A-Z\'`.' },
            { icon: '🔁', title: 'sed', md: 'Ersetzt **Text** per Muster: `sed \'s/alt/neu/g\'`.' },
            { icon: '🧮', title: 'awk', md: 'Arbeitet mit **Feldern** und kann rechnen: `awk \'{print $1}\'`.' },
          ],
        },
        {
          type: 'pipeline',
          input: { label: 'kunden.csv', text: KUNDEN },
          stages: [
            { cmd: 'cut -d, -f3 kunden.csv', note: 'Feld 3 (die Stadt), Trennzeichen Komma', out: 'Berlin\nHamburg\nBerlin\nLeipzig' },
            { cmd: 'sort -u', note: 'jede Stadt einmal', out: 'Berlin\nHamburg\nLeipzig' },
            { cmd: "tr 'a-z' 'A-Z'", note: 'Kleinbuchstaben in Großbuchstaben', out: 'BERLIN\nHAMBURG\nLEIPZIG' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Zeichen löschen mit tr -d',
          steps: [
            { cmd: "echo \"R2-D2\" | tr -d '0-9'", out: 'R-D' },
            { cmd: "echo \"a b c\" | tr -d ' '", out: 'abc' },
          ],
        },
        {
          type: 'text',
          md: 'Mit `-d` bekommt `tr` nur **eine** Zeichenliste und löscht jedes dieser Zeichen. `tr -d \'0-9\'` entfernt alle Ziffern. `tr -d \'\\r\'` entfernt die Wagenrücklauf-Zeichen (`\\r`), die Windows-Dateien am Zeilenende mitbringen.',
        },
        {
          type: 'anatomy',
          title: 'Ein sed-Ersetzungsbefehl',
          parts: [
            { label: 'Programm', color: 'gray', code: 'sed ', note: 'Stream-Editor: bearbeitet Text Zeile für Zeile' },
            { label: 'Befehl s', color: 'purple', code: "'s", note: 's steht für substitute (ersetzen)' },
            { label: 'Suchmuster', color: 'red', code: '/localhost', note: 'regulärer Ausdruck, nach dem gesucht wird' },
            { label: 'Ersatz', color: 'green', code: '/db.intern', note: 'Text, der eingesetzt wird' },
            { label: 'Flag g', color: 'orange', code: "/g'", note: 'global: jeden Treffer der Zeile ersetzen, nicht nur den ersten' },
            { label: 'Eingabe', color: 'blue', code: ' config.txt', note: 'Datei – oder stdin, wenn sie fehlt' },
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          md: '`sed` verändert die Datei nicht. Es gibt das Ergebnis auf stdout aus. Willst du es behalten, leite es in eine **neue** Datei um. Niemals `sed … datei > datei` – das leert die Datei, bevor sed sie liest.',
        },
        {
          type: 'anatomy',
          title: 'awk: Spalte summieren',
          parts: [
            { label: 'Programm', color: 'gray', code: 'awk ', note: 'liest Zeile für Zeile und zerlegt jede an Leerraum in Felder $1, $2 …' },
            { label: 'pro Zeile', color: 'teal', code: "'{ s += $10 }", note: 'für jede Zeile: Feld 10 (die Bytes) auf s addieren. $10 ist hier ein awk-Feld, keine Shell-Variable – die einfachen Anführungszeichen schützen es vor der Shell' },
            { label: 'am Ende', color: 'pink', code: " END { print s }'", note: 'nach der letzten Zeile die Summe ausgeben' },
            { label: 'Eingabe', color: 'blue', code: ' access.log', note: 'die Datei mit den Zugriffen' },
          ],
        },
        {
          type: 'text',
          md: 'Mit `-F` wählst du ein anderes Trennzeichen: `awk -F, \'{print $2}\' kunden.csv` gibt die Namen aus. Ein Muster in `/…/` vor dem Block wählt Zeilen aus: `awk \'/ERROR/ {print $2}\' app.log` bearbeitet nur die Fehlerzeilen.',
        },
        {
          type: 'compare',
          items: [
            { label: 'cut bei mehreren Leerzeichen', code: 'echo "rot   gruen" | cut -d\' \' -f2', tone: 'err', md: 'Gibt eine **leere Zeile** aus. Jedes Leerzeichen trennt ein Feld – zwischen zwei Leerzeichen liegt ein leeres Feld.' },
            { label: 'awk bei mehreren Leerzeichen', code: 'echo "rot   gruen" | awk \'{print $2}\'', tone: 'ok', md: 'Gibt `gruen` aus. awk fasst beliebig viel Leerraum zu einem Trenner zusammen.' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-cut-1',
            kind: 'terminal',
            title: 'Spalte ausschneiden',
            prompt: '`kunden.csv` hat die Spalten `Nummer,Name,Stadt`. Speichere nur die **Städte** in `staedte.txt` (Reihenfolge wie in der Datei, Duplikate bleiben).',
            setup: { files: { 'kunden.csv': KUNDEN } },
            hints: ['Trennzeichen mit `-d`, Feldnummer mit `-f`.', '`cut -d, -f3 kunden.csv > staedte.txt`'],
            solution: ['cut -d, -f3 kunden.csv > staedte.txt'],
            checks: [{ label: 'staedte.txt enthält die Städte', type: 'fileEquals', path: 'staedte.txt', text: 'Berlin\nHamburg\nBerlin\nLeipzig\n' }],
            explanation: '`cut` zählt Felder ab 1. Bei CSV-Dateien mit festem Trennzeichen ist cut das einfachste Werkzeug.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-tr-2',
            kind: 'predict',
            title: 'Zeichen ersetzen',
            prompt: 'Was gibt dieser Befehl aus?',
            code: "echo \"a,b,c\" | tr ',' '\\n'",
            expected: 'a\nb\nc',
            options: ['a b c', 'a\nb\nc', 'a\\nb\\nc', 'abc'],
            hints: ['`\\n` ist für tr ein Zeilenumbruch.'],
            explanation: 'tr ersetzt jedes Komma durch einen Zeilenumbruch. So wird aus einer Liste in einer Zeile eine Liste mit einem Eintrag pro Zeile – perfekt für `sort` und `uniq`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sed-3',
            kind: 'terminal',
            title: 'Server umziehen',
            prompt: 'Die Datenbank zieht um. Ersetze in `config.txt` **jedes** `localhost` durch `db.intern` und speichere das Ergebnis in `config.neu`.',
            setup: { files: { 'config.txt': CONFIG } },
            hints: ['`sed \'s/alt/neu/g\' datei` – und die Ausgabe in eine neue Datei umleiten.', "`sed 's/localhost/db.intern/g' config.txt > config.neu`"],
            solution: ["sed 's/localhost/db.intern/g' config.txt > config.neu"],
            checks: [
              { label: 'sed benutzt', type: 'commandUsed', pattern: 'sed\\s' },
              { label: 'config.neu ist korrekt', type: 'fileEquals', path: 'config.neu', text: 'host=db.intern\nbackup_host=db.intern\nport=5432\n# db.intern nur zum Testen\n' },
            ],
            explanation: 'Das `g` am Ende sorgt dafür, dass jeder Treffer pro Zeile ersetzt wird. Hier gibt es pro Zeile höchstens einen, aber mit `g` bist du auf der sicheren Seite. Das Original bleibt unverändert.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-sed-4',
            kind: 'predict',
            title: 'Mit oder ohne g?',
            prompt: 'Was gibt der Befehl aus?',
            code: "echo \"aaa\" | sed 's/a/b/'",
            expected: 'baa',
            options: ['bbb', 'baa', 'aab', 'b'],
            hints: ['Ohne das Flag `g` ersetzt sed pro Zeile nur den ersten Treffer.'],
            explanation: 'Ohne `g` ist nach dem ersten Treffer Schluss. `sed \'s/a/b/g\'` hätte `bbb` geliefert.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-awk-5',
            kind: 'terminal',
            title: 'Datenmenge summieren',
            prompt: 'Das letzte Feld (Feld 10) jeder Zeile in `access.log` ist die Antwortgröße in Bytes. Lass dir mit `awk` die **Summe** aller Bytes ausgeben.',
            setup: { files: { 'access.log': ACCESS_LOG } },
            hints: ['Addiere in jeder Zeile `$10` auf eine Variable und gib sie im `END`-Block aus.', "`awk '{ s += $10 } END { print s }' access.log`"],
            solution: ["awk '{ s += $10 } END { print s }' access.log"],
            checks: [
              { label: 'awk benutzt', type: 'commandUsed', pattern: 'awk\\s' },
              { label: 'Summe 32951 ausgegeben', type: 'outputContains', text: '32951' },
            ],
            explanation: 'awk-Variablen starten bei 0 und brauchen keine Deklaration. Der Block ohne Muster läuft für jede Zeile, `END` genau einmal nach der letzten Zeile.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-cut-6',
            kind: 'quiz',
            title: 'Das leere Feld',
            prompt: '`echo "rot   gruen" | cut -d\' \' -f2` gibt eine leere Zeile aus. Warum?',
            options: [
              'cut kann keine Leerzeichen als Trenner verwenden.',
              'Jedes einzelne Leerzeichen trennt ein Feld, Feld 2 liegt zwischen dem ersten und zweiten Leerzeichen und ist leer.',
              'Feld 2 gibt es nicht, weil cut ab 0 zählt.',
              'Die Anführungszeichen bei echo verhindern das Trennen.',
            ],
            answer: 1,
            hints: ['Zähle die Leerzeichen zwischen `rot` und `gruen`.'],
            explanation: 'cut fasst Trenner nicht zusammen. Bei Daten mit wechselnd vielen Leerzeichen nimmst du `awk \'{print $2}\'`, das beliebigen Leerraum als einen Trenner behandelt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-text-7',
            kind: 'match',
            title: 'Das richtige Werkzeug',
            prompt: 'Welches Werkzeug passt zu welcher Aufgabe?',
            pairs: [
              { left: 'cut', right: 'Feld 3 einer CSV-Datei ausgeben' },
              { left: 'tr', right: 'alle Kleinbuchstaben in Großbuchstaben umwandeln' },
              { left: 'sed', right: 'jedes „http:“ durch „https:“ ersetzen' },
              { left: 'awk', right: 'die Werte einer Spalte addieren' },
              { left: 'wc', right: 'Zeilen einer Datei zählen' },
            ],
            hints: ['tr arbeitet mit einzelnen Zeichen, sed mit ganzen Mustern.'],
            explanation: 'Jedes Werkzeug kann eine Sache besonders gut. In Pipes kombinierst du sie: erst schneiden, dann umbauen, dann zählen.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u07-l6',
      title: 'tee, Here-Doc und Here-String',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '📥', title: 'Daten', text: 'kommen über die Pipe' },
            { icon: '🔀', title: 'tee datei', text: 'schreibt eine Kopie in die Datei' },
            { icon: '📤', title: 'stdout', text: 'reicht dieselben Daten weiter' },
          ],
        },
        {
          type: 'text',
          md: '`tee` ist ein T-Stück für Datenströme: Es speichert eine Kopie und lässt die Daten trotzdem weiterfließen. Mit `tee -a` hängt es an, statt zu überschreiben.',
        },
        {
          type: 'pipeline',
          input: { label: 'app.log', text: APP_LOG },
          stages: [
            { cmd: 'grep ERROR app.log', note: 'Fehlerzeilen filtern', out: '2026-12-15 08:07:44 ERROR auth: Anmeldung fehlgeschlagen (max)\n2026-12-15 08:12:30 ERROR db: Verbindung verloren' },
            { cmd: 'tee fehler.txt', note: 'Kopie in fehler.txt, Daten fließen unverändert weiter', out: '2026-12-15 08:07:44 ERROR auth: Anmeldung fehlgeschlagen (max)\n2026-12-15 08:12:30 ERROR db: Verbindung verloren' },
            { cmd: 'wc -l', note: 'zählen', out: '2' },
          ],
        },
        { type: 'heading', text: 'Mehrzeiliger Text direkt im Skript' },
        {
          type: 'text',
          md: 'Ein **Here-Doc** (`<<ENDE`) liefert mehrere Zeilen als stdin – bis zu einer Zeile, die nur das Endwort enthält. Ein **Here-String** (`<<<`) liefert genau einen String als stdin.',
        },
        {
          type: 'compare',
          items: [
            { label: 'Here-Doc mit Ersetzung', code: 'name="Kim"\ncat <<EOF\nHallo $name\nEOF', tone: 'info', md: 'Variablen und `$( )` werden ersetzt. Ausgabe: `Hallo Kim`.' },
            { label: 'Here-Doc wörtlich', code: "name=\"Kim\"\ncat <<'EOF'\nHallo $name\nEOF", tone: 'neutral', md: 'Steht das Endwort in Anführungszeichen, bleibt alles wörtlich. Ausgabe: `Hallo $name`.' },
            { label: 'Here-String', code: 'wc -w <<< "eins zwei drei"', tone: 'ok', md: 'Ein String als stdin. Ausgabe: `3`.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Eine Datei mit Here-Doc anlegen',
          steps: [
            { cmd: "cat > gruss.txt <<'EOF'\nHallo!\nViele Grüße\nEOF" },
            { cmd: 'cat gruss.txt', out: 'Hallo!\nViele Grüße' },
            { cmd: 'read vorname nachname <<< "Ada Lovelace"' },
            { cmd: 'echo "$nachname"', out: 'Lovelace' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-tee-1',
            kind: 'terminal',
            title: 'Speichern und weiterzählen',
            prompt: 'Filtere die Zeilen mit `ERROR` aus `app.log`. Speichere sie mit `tee` in `fehler.txt` und zähle sie in derselben Pipeline mit `wc -l`.',
            setup: { files: { 'app.log': APP_LOG } },
            hints: ['Die Pipeline hat drei Glieder: grep, tee, wc.', '`grep ERROR app.log | tee fehler.txt | wc -l`'],
            solution: ['grep ERROR app.log | tee fehler.txt | wc -l'],
            checks: [
              { label: 'grep | tee fehler.txt | wc -l als eine Pipeline', type: 'commandUsed', pattern: '^\\s*grep\\s.*\\|\\s*tee\\s+fehler\\.txt\\s*\\|\\s*wc\\s+-l\\s*$' },
              { label: 'fehler.txt enthält genau die Fehlerzeilen', type: 'fileEquals', path: 'fehler.txt', text: '2026-12-15 08:07:44 ERROR auth: Anmeldung fehlgeschlagen (max)\n2026-12-15 08:12:30 ERROR db: Verbindung verloren\n' },
              { label: 'Anzahl 2 ausgegeben', type: 'outputContains', text: '2' },
            ],
            explanation: 'Mit einer einfachen Umleitung `> fehler.txt` wären die Daten in der Datei gelandet, und `wc` hätte nichts mehr bekommen. `tee` macht beides.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-heredoc-2',
            kind: 'terminal',
            title: 'Datei per Here-Doc',
            prompt: 'Lege mit `cat` und einem Here-Doc die Datei `einkauf.txt` an. Sie soll die drei Zeilen `Brot`, `Kaese` und `Apfel` enthalten.',
            hints: ['`cat > einkauf.txt <<\'EOF\'`, dann die Zeilen, dann eine Zeile nur mit `EOF`.'],
            solution: ["cat > einkauf.txt <<'EOF'\nBrot\nKaese\nApfel\nEOF"],
            checks: [
              { label: 'Here-Doc benutzt', type: 'commandUsed', pattern: '<<' },
              { label: 'einkauf.txt ist korrekt', type: 'fileEquals', path: 'einkauf.txt', text: 'Brot\nKaese\nApfel\n' },
            ],
            explanation: 'Im Labor gibt es keinen Editor. Mit `cat > datei <<\'EOF\'` schreibst du trotzdem beliebig lange Dateien. Das Endwort muss allein und ohne Einrückung in seiner Zeile stehen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-heredoc-3',
            kind: 'predict',
            title: 'Ersetzen oder nicht?',
            prompt: 'Was gibt das Skript aus?',
            code: "name=\"Kim\"\ncat <<EOF\nHallo $name\nEOF\ncat <<'EOF'\nTschüss $name\nEOF",
            expected: 'Hallo Kim\nTschüss $name',
            options: ['Hallo Kim\nTschüss Kim', 'Hallo Kim\nTschüss $name', 'Hallo $name\nTschüss $name', 'Hallo $name\nTschüss Kim'],
            hints: ['Achte auf die Anführungszeichen um das zweite `EOF`.'],
            explanation: 'Beim ersten Here-Doc ersetzt die Shell `$name`. Beim zweiten steht das Endwort in Anführungszeichen, daher bleibt der Text wörtlich.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-herestring-4',
            kind: 'script',
            title: 'Wörter zählen',
            fileName: 'woerter.sh',
            prompt: 'Schreibe ein Skript, das die Anzahl der Wörter im ersten Argument ausgibt. Benutze dafür `wc -w` mit einem **Here-String**.\n\nBeispiel: `bash woerter.sh "Das ist ein Test"` gibt `4` aus.',
            starter: '#!/bin/bash\n# Gib die Anzahl der Wörter in $1 aus\n',
            solution: '#!/bin/bash\n# Gib die Anzahl der Wörter in $1 aus\nwc -w <<< "$1"\n',
            tests: [
              { name: 'Vier Wörter', args: ['Das ist ein Test'], expectStdout: '4' },
              { name: 'Ein Wort', args: ['Hallo'], expectStdout: '1' },
            ],
            requires: [{ pattern: '<<<', message: 'Benutze einen Here-String (<<<).' }],
            hints: ['`befehl <<< "$1"` gibt den Inhalt von `$1` als stdin.', '`wc -w <<< "$1"`'],
            explanation: 'Der Here-String erspart dir `echo "$1" | wc -w`. Weil wc von stdin liest, steht kein Dateiname in der Ausgabe.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-heredoc-5',
            kind: 'fill',
            title: 'Konfiguration schreiben',
            prompt: 'Ergänze den Code so, dass `app.ini` mit zwei Zeilen angelegt wird und `$HOME` **nicht** ersetzt wird.',
            code: "cat > app.ini {{<<}} 'EOF'\npfad=$HOME/daten\nmodus=test\n{{EOF}}",
            hints: ['Here-Doc beginnt mit zwei spitzen Klammern.', 'Das Endwort muss genau so lauten wie am Anfang (ohne Anführungszeichen).'],
            explanation: 'Wegen `\'EOF\'` landet `$HOME` wörtlich in der Datei. Das Endwort am Schluss steht ohne Anführungszeichen.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u07-l7',
      title: 'Praxis: Logdateien auswerten',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '✂️', title: 'Feld holen', text: "awk '{print $1}'" },
            { icon: '🔤', title: 'sortieren', text: 'sort' },
            { icon: '🔢', title: 'zählen', text: 'uniq -c' },
            { icon: '📊', title: 'nach Anzahl', text: 'sort -rn' },
            { icon: '🏆', title: 'Top N', text: 'head -n 3' },
          ],
        },
        {
          type: 'text',
          md: 'Diese Kette ist ein Klassiker der Logauswertung: Sie beantwortet „Was kommt am häufigsten vor?“. Tausche nur das erste Glied aus, und du zählst IPs, Statuscodes, Pfade oder Benutzernamen.',
        },
        {
          type: 'pipeline',
          input: { label: 'access.log', text: ACCESS_LOG },
          stages: [
            { cmd: "awk '{print $1}' access.log", note: 'Feld 1: die IP-Adresse jeder Anfrage', out: '192.168.1.10\n10.0.0.5\n192.168.1.10\n172.16.0.3\n10.0.0.5\n192.168.1.10\n10.0.0.7\n10.0.0.5\n172.16.0.3\n192.168.1.10' },
            { cmd: 'sort', note: 'gleiche IPs nebeneinander', out: '10.0.0.5\n10.0.0.5\n10.0.0.5\n10.0.0.7\n172.16.0.3\n172.16.0.3\n192.168.1.10\n192.168.1.10\n192.168.1.10\n192.168.1.10' },
            { cmd: 'uniq -c', note: 'zählen', out: '      3 10.0.0.5\n      1 10.0.0.7\n      2 172.16.0.3\n      4 192.168.1.10' },
            { cmd: 'sort -rn', note: 'häufigste zuerst', out: '      4 192.168.1.10\n      3 10.0.0.5\n      2 172.16.0.3\n      1 10.0.0.7' },
            { cmd: 'head -n 3', note: 'die drei häufigsten', out: '      4 192.168.1.10\n      3 10.0.0.5\n      2 172.16.0.3' },
          ],
        },
        {
          type: 'playground',
          title: 'Logs untersuchen',
          md: 'Hier liegen `access.log` und `app.log`. Das System-Log findest du unter `/var/log/syslog`.',
          setup: { files: { 'access.log': ACCESS_LOG, 'app.log': APP_LOG } },
          suggestions: [
            "awk '{print $9}' access.log | sort | uniq -c",
            "grep ' 404 ' access.log",
            'tail -n 5 /var/log/syslog',
            "awk '{print $4}' app.log | sort | uniq -c | sort -rn",
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-praxis-1',
            kind: 'terminal',
            title: 'Top-3 der IP-Adressen',
            prompt: 'Ermittle die drei IP-Adressen mit den meisten Anfragen in `access.log` und speichere sie samt Anzahl in `top3.txt` – im Format von `uniq -c`, häufigste zuerst.',
            setup: { files: { 'access.log': ACCESS_LOG } },
            hints: ['Feld holen → sort → uniq -c → sort -rn → head.', "`awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -n 3 > top3.txt`"],
            solution: ["awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -n 3 > top3.txt"],
            checks: [{ label: 'top3.txt enthält die drei häufigsten IPs', type: 'fileEquals', path: 'top3.txt', text: '      4 192.168.1.10\n      3 10.0.0.5\n      2 172.16.0.3\n' }],
            explanation: 'Statt `awk \'{print $1}\'` geht hier auch `cut -d\' \' -f1`, weil zwischen den Feldern genau ein Leerzeichen steht. Ohne das erste `sort` würde uniq gleiche IPs nicht zusammenfassen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-praxis-2',
            kind: 'terminal',
            title: 'Statuscodes zählen',
            prompt: 'Feld 9 in `access.log` ist der HTTP-Statuscode. Zähle, wie oft jeder Code vorkommt, sortiert nach dem Code (kleinster zuerst), und speichere das Ergebnis im Format von `uniq -c` in `status.txt`.',
            setup: { files: { 'access.log': ACCESS_LOG } },
            hints: ['Wie die Top-N-Kette, aber ohne den zweiten `sort` und ohne `head`.', "`awk '{print $9}' access.log | sort | uniq -c > status.txt`"],
            solution: ["awk '{print $9}' access.log | sort | uniq -c > status.txt"],
            checks: [{ label: 'status.txt zählt jeden Code', type: 'fileEquals', path: 'status.txt', text: '      4 200\n      3 401\n      1 403\n      1 404\n      1 500\n' }],
            explanation: 'Weil alle Statuscodes dreistellig sind, sortiert auch das alphabetische `sort` sie richtig. Drei Anfragen mit 401 vom selben Rechner sind übrigens ein typisches Zeichen für falsche Passwörter.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-praxis-3',
            kind: 'script',
            title: 'Fehlerhafte Anfragen zählen',
            fileName: 'fehlerzahl.sh',
            prompt: 'Schreibe ein Skript, das eine Logdatei als einziges Argument bekommt und die Anzahl der Anfragen mit Status **4xx oder 5xx** (Feld 9 beginnt mit 4 oder 5) ausgibt:\n\n`Fehlerhafte Anfragen: 6`\n\nOhne Argument soll es `Verwendung: fehlerzahl.sh LOGDATEI` auf **stderr** schreiben und mit Exit-Code 1 enden.',
            setup: { files: { 'access.log': ACCESS_LOG } },
            starter: '#!/bin/bash\n# 1. Argument prüfen\n# 2. Feld 9 holen und Codes 4xx/5xx zählen\n# 3. Ergebnis ausgeben\n',
            solution: "#!/bin/bash\nif [[ $# -ne 1 ]]; then\n  echo \"Verwendung: fehlerzahl.sh LOGDATEI\" >&2\n  exit 1\nfi\nanzahl=$(awk '{print $9}' \"$1\" | grep -c '^[45]')\necho \"Fehlerhafte Anfragen: $anzahl\"\n",
            tests: [
              { name: 'access.log', args: ['access.log'], expectStdout: 'Fehlerhafte Anfragen: 6' },
              {
                name: 'Anderes Log',
                args: ['klein.log'],
                setup: { files: { 'klein.log': '10.1.1.1 - - [15/Dec/2026:11:00:00 +0100] "GET / HTTP/1.1" 200 100\n10.1.1.2 - - [15/Dec/2026:11:00:05 +0100] "GET /x HTTP/1.1" 503 0\n' } },
                expectStdout: 'Fehlerhafte Anfragen: 1',
              },
              { name: 'Ohne Argument', expectExit: 1, expectStderrContains: ['Verwendung'] },
            ],
            hints: [
              '`awk \'{print $9}\' "$1"` liefert die Codes. Welche davon beginnen mit 4 oder 5?',
              "`grep -c '^[45]'` zählt Zeilen, die mit 4 oder 5 beginnen.",
              "`anzahl=$(awk '{print $9}' \"$1\" | grep -c '^[45]')`",
            ],
            explanation: '`^` verankert das Muster am Zeilenanfang, `[45]` erlaubt genau eines der beiden Zeichen. So zählst du alle Client- und Serverfehler auf einmal. Die Prüfung auf `$#` gehört an den Anfang, damit das Skript nie ohne Datei weiterläuft.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-praxis-4',
            kind: 'terminal',
            title: 'System-Log durchsuchen',
            prompt: 'Suche in `/var/log/syslog` alle Zeilen, die `error` in beliebiger Schreibweise enthalten. Speichere sie in `syslog-fehler.txt` und lass dir danach mit `wc -l` anzeigen, wie viele es sind.',
            hints: ['Zwei Befehle: erst `grep -i … > datei`, dann `wc -l`.', '`grep -i error /var/log/syslog > syslog-fehler.txt`, dann `wc -l < syslog-fehler.txt`'],
            solution: ['grep -i error /var/log/syslog > syslog-fehler.txt', 'wc -l < syslog-fehler.txt'],
            checks: [
              { label: 'syslog mit grep -i durchsucht', type: 'commandUsed', pattern: 'grep\\s+-\\w*i.*syslog' },
              { label: 'syslog-fehler.txt angelegt', type: 'exists', path: 'syslog-fehler.txt', kind: 'file' },
              { label: 'Zeilen gezählt', type: 'commandUsed', pattern: 'wc\\s+-l' },
            ],
            explanation: 'System-Logs schreiben Fehler mal als `error`, mal als `Error` oder `ERROR`. Mit `-i` erwischst du alle. Auf einem echten System liegen Logs oft auch unter `/var/log/messages` oder im Journal (`journalctl`).',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u07-praxis-5',
            kind: 'script',
            title: 'Kurzbericht mit Here-Doc und tee',
            fileName: 'bericht.sh',
            prompt: 'Schreibe `bericht.sh LOGDATEI`. Es soll diesen Bericht ausgeben **und** gleichzeitig in `bericht.txt` speichern – drei Zeilen:\n\n- `Bericht: access.log`\n- `Anfragen: 10`\n- `Top-IP: 192.168.1.10 (4)`\n\nDie erste Zeile enthält das Argument, so wie es übergeben wurde. Die Top-IP ist die IP mit den meisten Anfragen, in Klammern ihre Anzahl.',
            setup: { files: { 'access.log': ACCESS_LOG } },
            starter: '#!/bin/bash\nlog="$1"\n# Anzahl der Zeilen ermitteln\n# häufigste IP und ihre Anzahl ermitteln\n# Bericht ausgeben und in bericht.txt speichern\n',
            solution: "#!/bin/bash\nlog=\"$1\"\nanfragen=$(wc -l < \"$log\")\nread -r anzahl ip <<< \"$(awk '{print $1}' \"$log\" | sort | uniq -c | sort -rn | head -n 1)\"\ntee bericht.txt <<EOF\nBericht: $log\nAnfragen: $anfragen\nTop-IP: $ip ($anzahl)\nEOF\n",
            tests: [
              {
                name: 'access.log',
                args: ['access.log'],
                expectStdout: 'Bericht: access.log\nAnfragen: 10\nTop-IP: 192.168.1.10 (4)',
                expectFiles: [{ path: 'bericht.txt', equals: 'Bericht: access.log\nAnfragen: 10\nTop-IP: 192.168.1.10 (4)\n' }],
              },
              {
                name: 'Kleines Log',
                args: ['klein.log'],
                setup: {
                  files: {
                    'klein.log': '10.1.1.1 - - [15/Dec/2026:11:00:00 +0100] "GET / HTTP/1.1" 200 100\n10.1.1.2 - - [15/Dec/2026:11:00:05 +0100] "GET / HTTP/1.1" 200 100\n10.1.1.2 - - [15/Dec/2026:11:00:09 +0100] "GET /x HTTP/1.1" 404 50\n',
                  },
                },
                expectStdout: 'Bericht: klein.log\nAnfragen: 3\nTop-IP: 10.1.1.2 (2)',
              },
            ],
            requires: [{ pattern: 'tee', message: 'Speichere den Bericht mit tee.' }],
            hints: [
              '`wc -l < "$log"` liefert nur die Zahl.',
              'Die Top-N-Kette mit `head -n 1` liefert z. B. `      4 192.168.1.10`. Mit `read -r anzahl ip <<< "$(…)"` zerlegst du die Zeile in zwei Variablen.',
              '`tee bericht.txt <<EOF` … `EOF` gibt den Here-Doc aus und speichert ihn.',
            ],
            explanation: '`read` mit Here-String zerlegt die Ausgabe der Pipeline an Leerraum – führende Leerzeichen von `uniq -c` stören dabei nicht. `tee` liest den Here-Doc von stdin, schreibt ihn in die Datei und auf den Bildschirm.',
          },
        },
      ],
    },
  ],
};
