import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u05',
  number: 5,
  title: 'Schleifen',
  subtitle: 'Wiederholen statt kopieren: for, while, until, Dateien zeilenweise lesen, break und continue',
  icon: '🔁',
  color: 'green',
  minutes: 75,
  lessons: [
    // ------------------------------------------------------------------
    {
      id: 'u05-l1',
      title: 'Die for-Schleife',
      blocks: [
        { type: 'diagram', name: 'loop-flow', caption: 'Nächsten Wert holen → Körper ausführen → wieder von vorn, bis die Liste leer ist.' },
        {
          type: 'text',
          md: 'Eine **Schleife** führt dieselben Befehle mehrmals aus. Die `for`-Schleife geht eine Liste durch: In jedem **Durchlauf** steht der nächste Wert in der Schleifenvariablen. Die Befehle zwischen `do` und `done` heißen **Schleifenkörper**.',
        },
        {
          type: 'trace',
          title: 'Drei Durchläufe',
          code: `for obst in Apfel Birne Kirsche; do
  echo "Ich mag $obst"
done
echo "Fertig"`,
          steps: [
            { line: 1, note: 'Erster Wert der Liste kommt in `obst`.', vars: { obst: 'Apfel' } },
            { line: 2, note: 'Körper läuft.', vars: { obst: 'Apfel' }, out: 'Ich mag Apfel' },
            { line: 1, note: 'Nächster Wert.', vars: { obst: 'Birne' }, out: 'Ich mag Apfel' },
            { line: 2, note: 'Körper läuft erneut.', vars: { obst: 'Birne' }, out: 'Ich mag Apfel\nIch mag Birne' },
            { line: 1, note: 'Letzter Wert.', vars: { obst: 'Kirsche' }, out: 'Ich mag Apfel\nIch mag Birne' },
            { line: 2, note: 'Körper läuft ein drittes Mal.', vars: { obst: 'Kirsche' }, out: 'Ich mag Apfel\nIch mag Birne\nIch mag Kirsche' },
            { line: 3, note: 'Liste ist leer → Schleife endet. `obst` behält den letzten Wert.', vars: { obst: 'Kirsche' }, out: 'Ich mag Apfel\nIch mag Birne\nIch mag Kirsche' },
            { line: 4, note: 'Weiter nach `done`.', vars: { obst: 'Kirsche' }, out: 'Ich mag Apfel\nIch mag Birne\nIch mag Kirsche\nFertig' },
          ],
        },
        {
          type: 'anatomy',
          title: 'Aufbau',
          lines: true,
          parts: [
            { label: 'Kopf', color: 'green', code: 'for datei in *.txt; do', note: 'Schleifenvariable `datei`, Liste `*.txt` (ein Glob).' },
            { label: 'Körper', color: 'blue', code: '  echo "Sichere $datei"\n  cp "$datei" "$datei.bak"', note: 'Läuft einmal pro Listenelement. `$datei` immer in Anführungszeichen.' },
            { label: 'Ende', color: 'purple', code: 'done', note: 'Zurück zum Kopf.' },
          ],
        },
        {
          type: 'table',
          head: ['Liste', 'Beispiel', 'ergibt'],
          rows: [
            ['Wörter', '`for f in rot grün blau`', 'rot, grün, blau'],
            ['Glob', '`for f in *.txt`', 'alle .txt-Dateien, alphabetisch'],
            ['Brace-Expansion', '`for i in {1..5}`', '1, 2, 3, 4, 5'],
            ['Befehlsausgabe', '`for i in $(seq 1 5)`', '1, 2, 3, 4, 5'],
            ['Skript-Argumente', '`for arg in "$@"`', 'jedes Argument einzeln'],
          ],
        },
        {
          type: 'text',
          md: 'Ein **Glob** ist ein Muster für Dateinamen: `*` steht für beliebig viele Zeichen. Die Shell ersetzt `*.txt` durch alle passenden Namen im Ordner. Passt keine Datei, bleibt das Muster als Text stehen – die Schleife läuft dann einmal mit `*.txt`. Bei der **Brace-Expansion** erzeugt die Shell aus `{1..5}` die Folge `1 2 3 4 5`.',
        },
        {
          type: 'terminalDemo',
          title: 'Über Dateien laufen',
          setup: { files: { 'bild.png': '', 'liste.txt': 'Milch\n', 'notiz.txt': 'Idee\n' } },
          steps: [
            { cmd: 'ls', out: 'bild.png  liste.txt  notiz.txt' },
            { cmd: 'for f in *.txt; do echo "Datei: $f"; done', out: 'Datei: liste.txt\nDatei: notiz.txt' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-for-1',
            kind: 'predict',
            title: 'Runden zählen',
            prompt: 'Was gibt das Skript aus?',
            code: `for i in {1..3}; do
  echo "Runde $i"
done
echo "Ende: $i"`,
            expected: 'Runde 1\nRunde 2\nRunde 3\nEnde: 3',
            hints: ['`{1..3}` wird zu `1 2 3`.', 'Was steht nach der Schleife noch in `i`?'],
            explanation: 'Die Schleife läuft dreimal. Danach behält `i` den letzten Wert – Schleifenvariablen sind ganz normale Variablen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-for-2',
            kind: 'predict',
            title: 'Leerzeichen in der Liste',
            prompt: 'Was gibt das Skript aus?',
            code: `for w in "rot grün" blau; do
  echo "[$w]"
done`,
            options: ['[rot grün]\n[blau]', '[rot]\n[grün]\n[blau]', '[rot grün blau]'],
            expected: '[rot grün]\n[blau]',
            hints: ['Anführungszeichen halten Wörter zusammen.'],
            explanation: '`"rot grün"` ist durch die Anführungszeichen **ein** Listenelement. Die Liste hat also zwei Einträge.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-for-3',
            kind: 'predict',
            title: 'Glob in der Liste',
            prompt: 'Im Ordner liegen `b.txt`, `a.txt` und `c.log`. Was gibt das Skript aus?',
            setup: { files: { 'b.txt': 'B\n', 'a.txt': 'A\n', 'c.log': 'C\n' } },
            code: `for f in *.txt; do
  echo "\${f%.txt}"
done`,
            expected: 'a\nb',
            hints: ['Ein Glob liefert passende Namen alphabetisch sortiert.', '`${f%.txt}` schneidet die Endung ab.'],
            explanation: '`*.txt` passt auf `a.txt` und `b.txt` (sortiert). `${f%.txt}` entfernt die Endung vom Ende des Namens.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-for-4',
            kind: 'terminal',
            title: 'Fünf Kapitel',
            prompt:
              'Lege mit **einer** for-Schleife die Dateien `kapitel1.txt` bis `kapitel5.txt` an. Jede Datei soll die Zeile `Kapitel N` enthalten, z. B. `Kapitel 3` in `kapitel3.txt`.',
            hints: [
              'Liste: `{1..5}`. Im Körper: `echo … > …`.',
              '`for i in {1..5}; do echo "Kapitel $i" > "kapitel$i.txt"; done`',
            ],
            checks: [
              { label: 'kapitel1.txt enthält „Kapitel 1“', type: 'fileContains', path: 'kapitel1.txt', text: 'Kapitel 1' },
              { label: 'kapitel3.txt enthält „Kapitel 3“', type: 'fileContains', path: 'kapitel3.txt', text: 'Kapitel 3' },
              { label: 'kapitel5.txt enthält „Kapitel 5“', type: 'fileContains', path: 'kapitel5.txt', text: 'Kapitel 5' },
              { label: 'for-Schleife verwendet', type: 'commandUsed', pattern: '\\bfor\\b' },
            ],
            solution: ['for i in {1..5}; do echo "Kapitel $i" > "kapitel$i.txt"; done'],
            explanation: 'In einer Zeile trennst du Kopf, Körper und `done` mit `;`. Der Dateiname entsteht in jedem Durchlauf neu aus `$i`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-for-5',
            kind: 'script',
            title: 'Endungen tauschen',
            fileName: 'umbenennen.sh',
            prompt:
              'Schreibe `umbenennen.sh`: Es benennt alle `.txt`-Dateien im aktuellen Ordner in `.bak` um und meldet jede Umbenennung als `alt.txt -> alt.bak`. Andere Dateien bleiben unberührt.',
            setup: { files: { 'notiz.txt': 'Hallo\n', 'liste.txt': 'Milch\n', 'bild.png': 'PNG\n' } },
            starter: `#!/bin/bash
for f in *.txt; do
  echo "$f"
done
`,
            solution: `#!/bin/bash
for f in *.txt; do
  neu="\${f%.txt}.bak"
  mv "$f" "$neu"
  echo "$f -> $neu"
done
`,
            tests: [
              {
                name: 'zwei Dateien umbenannt',
                expectStdout: 'liste.txt -> liste.bak\nnotiz.txt -> notiz.bak',
                expectExit: 0,
                expectFiles: [
                  { path: 'liste.bak', contains: 'Milch' },
                  { path: 'notiz.bak', contains: 'Hallo' },
                  { path: 'notiz.txt', exists: false },
                  { path: 'bild.png', exists: true },
                ],
              },
            ],
            requires: [{ pattern: '\\bfor\\b', message: 'Verwende eine for-Schleife.' }],
            hints: [
              'Den neuen Namen baust du mit `${f%.txt}.bak`.',
              'Im Körper: `mv "$f" "${f%.txt}.bak"` und danach das `echo`.',
            ],
            explanation:
              'Der Glob `*.txt` liefert nur die passenden Dateien. `${f%.txt}` entfernt die Endung, dann hängst du `.bak` an. Anführungszeichen schützen Namen mit Leerzeichen.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u05-l2',
      title: 'Zählschleifen: seq, {a..b} und C-Stil',
      blocks: [
        {
          type: 'compare',
          items: [
            { label: 'Brace-Expansion', code: 'for i in {1..5}; do', tone: 'ok', md: 'Kurz, aber nur mit **festen** Zahlen.' },
            { label: 'seq', code: 'for i in $(seq 1 "$n"); do', tone: 'ok', md: 'Funktioniert auch mit Variablen. `seq` ist ein eigenes Programm.' },
            { label: 'C-Stil', code: 'for (( i=1; i<=n; i++ )); do', tone: 'ok', md: 'Start, Bedingung, Schritt – flexibel und ohne externes Programm. Der Name stammt von der Programmiersprache C.' },
          ],
        },
        {
          type: 'anatomy',
          title: 'Die C-Stil-Schleife',
          parts: [
            { label: 'Start', color: 'green', code: 'for (( i=1;', note: 'Läuft einmal vor dem ersten Durchlauf.' },
            { label: 'Bedingung', color: 'orange', code: ' i<=5;', note: 'Wird vor jedem Durchlauf geprüft. Falsch → Schleife endet.' },
            { label: 'Schritt', color: 'blue', code: ' i++ )); do\n', note: 'Läuft nach jedem Durchlauf. `i++` erhöht um 1, `i+=2` um 2.' },
            { label: 'Körper', color: 'gray', code: '  echo "$i"\n', note: 'Wie bei jeder for-Schleife.' },
            { label: 'Ende', color: 'purple', code: 'done', note: '' },
          ],
        },
        {
          type: 'table',
          head: ['Schreibweise', 'ergibt'],
          rows: [
            ['`{1..5}`', '1 2 3 4 5'],
            ['`{5..1}`', '5 4 3 2 1'],
            ['`{0..20..5}`', '0 5 10 15 20'],
            ['`{01..03}`', '01 02 03'],
            ['`seq 5`', '1 bis 5, je eine Zeile'],
            ['`seq 2 5`', '2 bis 5'],
            ['`seq 0 5 20`', '0 5 10 15 20 (Start, Schritt, Ende)'],
          ],
        },
        {
          type: 'callout',
          tone: 'danger',
          title: '{1..$n} funktioniert nicht',
          md: 'Die Shell erweitert `{1..5}` **bevor** sie Variablen einsetzt. Bei `n=3` bleibt `{1..$n}` einfach der Text `{1..3}`. Mit Variablen nimm `$(seq 1 "$n")` oder `for (( i=1; i<=n; i++ ))`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-zaehl-1',
            kind: 'predict',
            title: 'Rückwärts in Dreierschritten',
            prompt: 'Was gibt das Skript aus?',
            code: `for (( i=10; i>0; i-=3 )); do
  echo $i
done`,
            expected: '10\n7\n4\n1',
            hints: ['Nach 1 kommt -2. Ist -2 > 0?'],
            explanation: 'Start 10, dann 7, 4, 1. Danach wäre `i` gleich -2 – die Bedingung `i>0` ist falsch, die Schleife endet.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-zaehl-2',
            kind: 'bug',
            title: 'Zählen bis n',
            prompt: '`bash zeilen.sh 3` soll „Zeile 1“ bis „Zeile 3“ ausgeben, gibt aber nur `Zeile {1..3}` aus. Welche Zeile ist schuld?',
            code: `#!/bin/bash
n=$1
for i in {1..$n}; do
  echo "Zeile $i"
done`,
            bugLines: [3],
            hints: ['In welcher Reihenfolge erledigt die Shell Brace-Expansion und Variablen?'],
            explanation:
              'Brace-Expansion passiert vor dem Einsetzen von Variablen. `{1..$n}` ist deshalb kein gültiger Bereich. Richtig: `for i in $(seq 1 "$n")` oder `for (( i=1; i<=n; i++ ))`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-zaehl-3',
            kind: 'fill',
            title: 'Gerade Zahlen',
            prompt: 'Ergänze die C-Stil-Schleife so, dass sie 0, 2, 4, 6, 8 und 10 ausgibt.',
            code: `for (( i={{0}}; i{{<=}}10; i{{+=2|=i+2}} )); do
  echo $i
done`,
            hints: ['Start bei 0, 10 soll noch dabei sein, Schritt 2.'],
            explanation: '`i=0` startet, `i<=10` schließt die 10 mit ein, `i+=2` springt jeweils um 2 weiter.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-zaehl-4',
            kind: 'script',
            title: 'Countdown',
            fileName: 'countdown.sh',
            prompt: 'Schreibe `countdown.sh`: Es zählt von der Zahl in `$1` herunter bis 1 (je eine Zeile) und gibt dann `Start!` aus. Verwende eine C-Stil-Schleife.',
            starter: `#!/bin/bash
n=$1
echo "Start!"
`,
            solution: `#!/bin/bash
n=$1
for (( i=n; i>=1; i-- )); do
  echo "$i"
done
echo "Start!"
`,
            tests: [
              { name: 'ab 3', args: ['3'], expectStdout: '3\n2\n1\nStart!', expectExit: 0 },
              { name: 'ab 1', args: ['1'], expectStdout: '1\nStart!', expectExit: 0 },
              { name: 'ab 5', args: ['5'], expectStdout: '5\n4\n3\n2\n1\nStart!', expectExit: 0 },
            ],
            requires: [{ pattern: 'for\\s*\\(\\(', message: 'Verwende eine Schleife im C-Stil: for (( … )).' }],
            hints: ['Start bei `n`, Bedingung `i>=1`, Schritt `i--`.', '`for (( i=n; i>=1; i-- )); do echo "$i"; done`'],
            explanation: 'Im C-Stil kannst du direkt mit der Variablen starten und rückwärts zählen – das geht mit `{n..1}` nicht.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u05-l3',
      title: 'while und until',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '❓', title: 'Bedingung prüfen', text: 'Ein Befehl oder Test, z. B. `(( n < 3 ))`' },
            { icon: '🔁', title: 'Wahr → Körper', text: 'danach zurück zur Prüfung' },
            { icon: '🚪', title: 'Falsch → Ende', text: 'weiter hinter `done`' },
          ],
        },
        {
          type: 'text',
          md: '`while` wiederholt, **solange** die Bedingung wahr ist (Exit-Code 0). Du weißt vorher nicht, wie viele Durchläufe es werden – darum musst du im Körper selbst dafür sorgen, dass die Bedingung irgendwann falsch wird.',
        },
        {
          type: 'trace',
          title: 'Ein Zähler mit while',
          code: `zaehler=1
while (( zaehler <= 3 )); do
  echo "Durchlauf $zaehler"
  (( zaehler += 1 ))
done
echo "Danach: $zaehler"`,
          steps: [
            { line: 1, note: 'Startwert.', vars: { zaehler: '1' } },
            { line: 2, note: '1 <= 3 → wahr.', vars: { zaehler: '1' } },
            { line: 3, note: 'Ausgabe.', vars: { zaehler: '1' }, out: 'Durchlauf 1' },
            { line: 4, note: 'Hochzählen.', vars: { zaehler: '2' }, out: 'Durchlauf 1' },
            { line: 2, note: '2 <= 3 → wahr.', vars: { zaehler: '2' }, out: 'Durchlauf 1' },
            { line: 3, note: 'Ausgabe.', vars: { zaehler: '2' }, out: 'Durchlauf 1\nDurchlauf 2' },
            { line: 4, note: 'Hochzählen.', vars: { zaehler: '3' }, out: 'Durchlauf 1\nDurchlauf 2' },
            { line: 2, note: '3 <= 3 → wahr.', vars: { zaehler: '3' }, out: 'Durchlauf 1\nDurchlauf 2' },
            { line: 3, note: 'Ausgabe.', vars: { zaehler: '3' }, out: 'Durchlauf 1\nDurchlauf 2\nDurchlauf 3' },
            { line: 4, note: 'Hochzählen.', vars: { zaehler: '4' }, out: 'Durchlauf 1\nDurchlauf 2\nDurchlauf 3' },
            { line: 2, note: '4 <= 3 → falsch. Die Schleife endet.', vars: { zaehler: '4' }, out: 'Durchlauf 1\nDurchlauf 2\nDurchlauf 3' },
            { line: 6, note: 'Weiter hinter `done`.', vars: { zaehler: '4' }, out: 'Durchlauf 1\nDurchlauf 2\nDurchlauf 3\nDanach: 4' },
          ],
        },
        {
          type: 'compare',
          items: [
            { label: 'while – solange', code: 'while (( n < 3 )); do\n  (( n += 1 ))\ndone', tone: 'ok', md: 'Läuft, **solange** die Bedingung wahr ist.' },
            { label: 'until – bis', code: 'until (( n >= 3 )); do\n  (( n += 1 ))\ndone', tone: 'ok', md: 'Läuft, **bis** die Bedingung wahr wird. Dasselbe Ergebnis, umgekehrt formuliert.' },
          ],
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Endlosschleifen vermeiden',
          md: 'Vergisst du `(( zaehler += 1 ))`, bleibt die Bedingung für immer wahr – das Skript hängt. Im echten Terminal stoppst du es mit **Strg+C**. Prüfe bei jeder while-Schleife: Was im Körper bringt die Bedingung irgendwann zum Kippen? `while true` ist nur sinnvoll, wenn im Körper ein `break` steht – es beendet die Schleife (mehr dazu in Lektion 5).',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-while-1',
            kind: 'predict',
            title: 'Verdoppeln',
            prompt: 'Was gibt das Skript aus?',
            code: `zahl=1
while (( zahl < 100 )); do
  zahl=$(( zahl * 2 ))
done
echo $zahl`,
            expected: '128',
            hints: ['1, 2, 4, 8, … – wann ist die Zahl zum ersten Mal nicht mehr kleiner als 100?'],
            explanation: 'Nach 64 ist die Bedingung noch wahr, also wird verdoppelt: 128. Dann ist `128 < 100` falsch und die Schleife endet.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-while-2',
            kind: 'predict',
            title: 'until rückwärts',
            prompt: 'Was gibt das Skript aus?',
            code: `n=5
until (( n < 2 )); do
  echo $n
  (( n -= 2 ))
done`,
            expected: '5\n3',
            hints: ['until läuft, solange die Bedingung **falsch** ist.'],
            explanation: '5 und 3 sind nicht kleiner als 2 → Ausgabe. Danach ist `n` gleich 1, `1 < 2` ist wahr, also stoppt until.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-while-3',
            kind: 'order',
            title: 'Zähler bauen',
            prompt: 'Bringe die Zeilen in eine Reihenfolge, die `1`, `2` und `3` ausgibt und danach endet.',
            lines: ['i=1', 'while (( i <= 3 )); do', '  echo "$i"', '  (( i += 1 ))', 'done'],
            hints: ['Der Startwert muss vor der Schleife stehen.'],
            explanation: 'Startwert, Kopf mit Bedingung, Körper mit Ausgabe und Hochzählen, `done`. Stünde `(( i += 1 ))` vor dem `echo`, käme 2, 3, 4 heraus.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-while-4',
            kind: 'script',
            title: 'Summe bis n',
            fileName: 'summe.sh',
            prompt: 'Schreibe `summe.sh`: Es addiert alle Zahlen von 1 bis `$1` mit einer while-Schleife und gibt `Summe 1 bis <n>: <summe>` aus.',
            starter: `#!/bin/bash
n=$1
summe=0
echo "Summe 1 bis $n: $summe"
`,
            solution: `#!/bin/bash
n=$1
summe=0
i=1
while (( i <= n )); do
  (( summe += i ))
  (( i += 1 ))
done
echo "Summe 1 bis $n: $summe"
`,
            tests: [
              { name: 'n=4', args: ['4'], expectStdout: 'Summe 1 bis 4: 10', expectExit: 0 },
              { name: 'n=100', args: ['100'], expectStdout: 'Summe 1 bis 100: 5050', expectExit: 0 },
              { name: 'n=1', args: ['1'], expectStdout: 'Summe 1 bis 1: 1', expectExit: 0 },
            ],
            requires: [{ pattern: '\\bwhile\\b', message: 'Verwende eine while-Schleife.' }],
            hints: ['Du brauchst einen Zähler `i` und eine Summe.', '`while (( i <= n )); do (( summe += i )); (( i += 1 )); done`'],
            explanation:
              'Die Schleife addiert in jedem Durchlauf den aktuellen Zähler zur Summe und zählt dann weiter. Bei `i > n` ist Schluss. (Carl Friedrich Gauß hätte übrigens `n * (n + 1) / 2` gerechnet.)',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u05-l4',
      title: 'Dateien zeilenweise lesen',
      blocks: [
        {
          type: 'anatomy',
          title: 'Das Standardmuster',
          parts: [
            { label: 'Schleife', color: 'green', code: 'while', note: 'Läuft, solange `read` erfolgreich ist.' },
            {
              label: 'IFS leeren',
              color: 'orange',
              code: ' IFS=',
              note: '`IFS` legt fest, an welchen Zeichen `read` trennt (normal: Leerzeichen, Tab, Zeilenumbruch). Leer gesetzt – und nur für dieses `read` – bleiben Leerzeichen am Zeilenanfang und -ende erhalten.',
            },
            { label: 'Zeile lesen', color: 'blue', code: ' read -r zeile; do\n', note: '`read` liest eine Zeile in `zeile`. `-r` lässt Backslashes in Ruhe. Am Dateiende liefert read Exit-Code 1.' },
            { label: 'Körper', color: 'gray', code: '  echo "Gelesen: $zeile"\n', note: 'Einmal pro Zeile.' },
            { label: 'Eingabe', color: 'pink', code: 'done < einkauf.txt', note: 'Die Umleitung gilt für die ganze Schleife: Jedes `read` holt die nächste Zeile.' },
          ],
        },
        {
          type: 'trace',
          title: 'Zeilen nummerieren',
          setup: { files: { 'einkauf.txt': 'Milch\nBrot\n' } },
          code: `nr=0
while IFS= read -r zeile; do
  nr=$(( nr + 1 ))
  echo "$nr: $zeile"
done < einkauf.txt
echo "$nr Zeilen"`,
          steps: [
            { line: 1, note: 'einkauf.txt enthält „Milch“ und „Brot“.', vars: { nr: '0' } },
            { line: 2, note: 'read holt die 1. Zeile → Erfolg.', vars: { nr: '0', zeile: 'Milch' } },
            { line: 3, note: 'Zählen.', vars: { nr: '1', zeile: 'Milch' } },
            { line: 4, note: 'Ausgabe.', vars: { nr: '1', zeile: 'Milch' }, out: '1: Milch' },
            { line: 2, note: 'read holt die 2. Zeile.', vars: { nr: '1', zeile: 'Brot' }, out: '1: Milch' },
            { line: 3, note: 'Zählen.', vars: { nr: '2', zeile: 'Brot' }, out: '1: Milch' },
            { line: 4, note: 'Ausgabe.', vars: { nr: '2', zeile: 'Brot' }, out: '1: Milch\n2: Brot' },
            { line: 2, note: 'Dateiende → read liefert 1 → Schleife endet.', vars: { nr: '2', zeile: '' }, out: '1: Milch\n2: Brot' },
            { line: 6, note: '`nr` ist auch nach der Schleife noch da.', vars: { nr: '2', zeile: '' }, out: '1: Milch\n2: Brot\n2 Zeilen' },
          ],
        },
        {
          type: 'compare',
          items: [
            {
              label: 'for über $(cat …)',
              code: 'for z in $(cat namen.txt); do\n  echo "[$z]"\ndone',
              tone: 'err',
              md: 'Zerlegt an **jedem** Leerzeichen: Aus „Anna Maier“ werden zwei Durchläufe.',
            },
            {
              label: 'while read',
              code: 'while IFS= read -r z; do\n  echo "[$z]"\ndone < namen.txt',
              tone: 'ok',
              md: 'Genau ein Durchlauf pro Zeile – Leerzeichen bleiben, wo sie sind.',
            },
          ],
        },
        {
          type: 'text',
          md: '`read` kann eine Zeile auch auf mehrere Variablen verteilen. Mit `IFS=,` trennt es an Kommas – praktisch für CSV-Dateien: `while IFS=, read -r name stadt; do …`. Die letzte Variable bekommt den ganzen Rest der Zeile.',
        },
        {
          type: 'text',
          md: 'Statt aus einer Datei kann die Schleife auch aus einer **Pipe** lesen: `befehl1 | befehl2` gibt die Ausgabe von `befehl1` als Eingabe an `befehl2` weiter (ausführlich in Einheit 7). Unten filtert `grep -v` zuerst alle Zeilen heraus, die mit `#` beginnen – `-v` zeigt nur Zeilen, die **nicht** passen.',
        },
        {
          type: 'pipeline',
          input: { label: 'konfig.txt', text: '# Einstellungen\nfarbe=blau\n# Größe in px\nbreite=800' },
          stages: [
            { cmd: "grep -v '^#' konfig.txt", note: 'Kommentarzeilen entfernen.', out: 'farbe=blau\nbreite=800' },
            {
              cmd: "while IFS='=' read -r name wert; do echo \"$name ist $wert\"; done",
              note: 'Jede Zeile am `=` in Name und Wert zerlegen.',
              out: 'farbe ist blau\nbreite ist 800',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Pipe in while: Variablen gehen verloren',
          md: 'Jeder Teil einer Pipe läuft in einer eigenen **Subshell** (einer Kopie der Shell). Zählst du in `befehl | while read …` etwas hoch, ist der Wert nach der Schleife wieder weg. Lies deshalb mit `done < datei`, wenn du Ergebnisse nach der Schleife brauchst.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-lesen-1',
            kind: 'predict',
            title: 'for zerlegt Wörter',
            prompt: '`namen.txt` enthält die Zeilen `Anna Maier` und `Ben Ott`. Was gibt das Skript aus?',
            setup: { files: { 'namen.txt': 'Anna Maier\nBen Ott\n' } },
            code: `for x in $(cat namen.txt); do
  echo "[$x]"
done`,
            options: ['[Anna Maier]\n[Ben Ott]', '[Anna]\n[Maier]\n[Ben]\n[Ott]', '[Anna Maier Ben Ott]'],
            expected: '[Anna]\n[Maier]\n[Ben]\n[Ott]',
            hints: ['`$(cat …)` steht ohne Anführungszeichen – was passiert dann?'],
            explanation:
              'Die ungeschützte Befehlsersetzung wird an Leerzeichen **und** Zeilenumbrüchen zerlegt. So entstehen vier Wörter. Für Zeilen nimmst du `while IFS= read -r`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-lesen-2',
            kind: 'predict',
            title: 'Verschwundener Zähler',
            prompt: 'Was gibt das Skript aus?',
            code: `anzahl=0
printf 'a\\nb\\nc\\n' | while read -r z; do
  anzahl=$(( anzahl + 1 ))
done
echo "Anzahl: $anzahl"`,
            options: ['Anzahl: 3', 'Anzahl: 0', 'Anzahl: 1'],
            expected: 'Anzahl: 0',
            hints: ['Wo läuft die while-Schleife, wenn sie hinter einer Pipe steht?'],
            explanation:
              'Die Schleife läuft hinter der Pipe in einer Subshell. Dort wird zwar bis 3 gezählt, aber diese Kopie verschwindet mit dem Ende der Pipe. Die Haupt-Shell sieht weiter `anzahl=0`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-lesen-3',
            kind: 'script',
            title: 'Zeilen nummerieren',
            fileName: 'nummeriere.sh',
            prompt:
              'Schreibe `nummeriere.sh`: Es liest Zeilen von der Standardeingabe und gibt jede als `<nr>: <zeile>` aus, beginnend bei 1. Leerzeichen am Zeilenanfang und Backslashes müssen erhalten bleiben.',
            starter: `#!/bin/bash
nr=0
while read zeile; do
  echo "$zeile"
done
`,
            solution: `#!/bin/bash
nr=0
while IFS= read -r zeile; do
  nr=$(( nr + 1 ))
  echo "$nr: $zeile"
done
`,
            tests: [
              { name: 'Einkaufsliste', stdin: 'Milch\nBrot\nKäse\n', expectStdout: '1: Milch\n2: Brot\n3: Käse', expectExit: 0 },
              { name: 'Einrückung bleibt', stdin: 'Liste:\n  eingerückt\n', expectStdout: '1: Liste:\n2:   eingerückt', expectExit: 0 },
              { name: 'Backslash bleibt', stdin: 'Pfad C:\\temp\n', expectStdout: '1: Pfad C:\\temp', expectExit: 0 },
            ],
            requires: [{ pattern: 'read\\s+-r', message: 'Verwende read -r.' }],
            hints: [
              'Ohne `< datei` liest `read` von der Standardeingabe.',
              '`while IFS= read -r zeile; do …; done`',
            ],
            explanation:
              '`IFS=` verhindert, dass führende Leerzeichen abgeschnitten werden, `-r` verhindert, dass `\\t` zu `t` wird. Zusammen bekommst du jede Zeile genau so, wie sie ist.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-lesen-4',
            kind: 'script',
            title: 'CSV auswerten',
            fileName: 'personen.sh',
            prompt:
              'In `personen.csv` steht pro Zeile `name,stadt,alter`. Schreibe `personen.sh`, das für jede Zeile `<name> (<alter>) wohnt in <stadt>.` ausgibt und am Ende `Personen: <anzahl>`.',
            setup: { files: { 'personen.csv': 'Anna,Berlin,34\nBen,Köln,28\nCarla,Bad Tölz,51\n' } },
            starter: `#!/bin/bash
while IFS= read -r zeile; do
  echo "$zeile"
done < personen.csv
`,
            solution: `#!/bin/bash
anzahl=0
while IFS=, read -r name stadt alter; do
  echo "$name ($alter) wohnt in $stadt."
  anzahl=$(( anzahl + 1 ))
done < personen.csv
echo "Personen: $anzahl"
`,
            tests: [
              {
                name: 'drei Personen',
                expectStdout: 'Anna (34) wohnt in Berlin.\nBen (28) wohnt in Köln.\nCarla (51) wohnt in Bad Tölz.\nPersonen: 3',
                expectExit: 0,
              },
              {
                name: 'andere Datei',
                setup: { files: { 'personen.csv': 'Dana,Ulm,19\n' } },
                expectStdout: 'Dana (19) wohnt in Ulm.\nPersonen: 1',
                expectExit: 0,
              },
            ],
            requires: [{ pattern: 'IFS=[\'"]?,', message: 'Trenne die Felder mit IFS=, beim read.' }],
            hints: [
              '`read` kann direkt in drei Variablen lesen: `IFS=, read -r name stadt alter`.',
              'Den Zähler erhöhst du im Körper, die Anzahl gibst du nach `done < personen.csv` aus.',
            ],
            explanation:
              'Mit `IFS=,` trennt read nur an Kommas, darum bleibt „Bad Tölz“ ein Feld. Weil die Datei per `<` umgeleitet ist und keine Pipe im Spiel ist, ist `anzahl` nach der Schleife noch da.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-lesen-5',
            kind: 'terminal',
            title: 'Ordner aus einer Liste',
            prompt: 'In `projekte.txt` steht pro Zeile ein Projektname. Lege mit einer while-read-Schleife für jede Zeile einen gleichnamigen Ordner an.',
            setup: { files: { 'projekte.txt': 'alpha\nbeta\ngamma\n' } },
            hints: ['`while IFS= read -r name; do …; done < projekte.txt`', 'Im Körper: `mkdir "$name"`'],
            checks: [
              { label: 'Ordner alpha', type: 'exists', path: 'alpha', kind: 'dir' },
              { label: 'Ordner beta', type: 'exists', path: 'beta', kind: 'dir' },
              { label: 'Ordner gamma', type: 'exists', path: 'gamma', kind: 'dir' },
              { label: 'while read verwendet', type: 'commandUsed', pattern: 'while.*read' },
            ],
            solution: ['while IFS= read -r name; do mkdir "$name"; done < projekte.txt'],
            explanation: 'Die Schleife liest die Datei Zeile für Zeile und ruft für jede Zeile `mkdir` auf. Kommen neue Projekte dazu, trägst du sie einfach in die Liste ein.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u05-l5',
      title: 'break, continue und verschachtelte Schleifen',
      blocks: [
        {
          type: 'cards',
          columns: 2,
          items: [
            { icon: '⏭️', title: 'continue', md: 'Bricht nur den **aktuellen Durchlauf** ab und springt zum nächsten.', tone: 'info' },
            { icon: '⏹️', title: 'break', md: 'Beendet die **ganze Schleife** sofort. Weiter geht es hinter `done`.', tone: 'warn' },
          ],
        },
        {
          type: 'trace',
          title: 'Überspringen und abbrechen',
          code: `for n in 1 2 3 4 5 6; do
  (( n == 2 )) && continue
  (( n == 5 )) && break
  echo "n=$n"
done
echo "fertig"`,
          steps: [
            { line: 1, note: 'Erster Durchlauf.', vars: { n: '1' } },
            { line: 4, note: 'Weder 2 noch 5 → Ausgabe.', vars: { n: '1' }, out: 'n=1' },
            { line: 2, note: 'n ist 2 → continue: Rest des Körpers überspringen.', vars: { n: '2' }, out: 'n=1' },
            { line: 4, note: 'n ist 3 → Ausgabe.', vars: { n: '3' }, out: 'n=1\nn=3' },
            { line: 4, note: 'n ist 4 → Ausgabe.', vars: { n: '4' }, out: 'n=1\nn=3\nn=4' },
            { line: 3, note: 'n ist 5 → break: Schleife sofort verlassen. 6 kommt nie dran.', vars: { n: '5' }, out: 'n=1\nn=3\nn=4' },
            { line: 6, note: 'Weiter hinter `done`.', vars: { n: '5' }, out: 'n=1\nn=3\nn=4\nfertig' },
          ],
        },
        { type: 'heading', text: 'Schleifen in Schleifen' },
        {
          type: 'text',
          md: 'Eine Schleife kann im Körper eine weitere Schleife enthalten. Die **innere** Schleife läuft dann bei jedem Durchlauf der **äußeren** komplett durch. So entstehen Tabellen: außen die Zeilen, innen die Spalten.',
        },
        {
          type: 'code',
          title: 'einmaleins.sh',
          code: `for (( z=1; z<=3; z++ )); do
  for (( s=1; s<=3; s++ )); do
    printf '%4d' $(( z * s ))
  done
  echo
done`,
        },
        {
          type: 'terminalDemo',
          setup: { files: { 'einmaleins.sh': "for (( z=1; z<=3; z++ )); do\n  for (( s=1; s<=3; s++ )); do\n    printf '%4d' $(( z * s ))\n  done\n  echo\ndone\n" } },
          steps: [{ cmd: 'bash einmaleins.sh', out: '   1   2   3\n   2   4   6\n   3   6   9' }],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Ausgabe ausrichten',
          md: '`printf \'%4d\'` gibt eine Zahl rechtsbündig in 4 Zeichen Breite aus – ohne Zeilenumbruch. Das leere `echo` danach beendet die Zeile. `break` und `continue` wirken nur auf die innerste Schleife; `break 2` verlässt zwei Ebenen.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-break-1',
            kind: 'predict',
            title: 'Überspringen oder stoppen?',
            prompt: 'Was gibt das Skript aus?',
            code: `for wort in Apfel Pause Birne STOP Kirsche; do
  [[ $wort == Pause ]] && continue
  [[ $wort == STOP ]] && break
  echo "$wort"
done`,
            expected: 'Apfel\nBirne',
            hints: ['Nach STOP läuft kein Durchlauf mehr.'],
            explanation: '„Pause“ wird per `continue` übersprungen, bei „STOP“ beendet `break` die Schleife – „Kirsche“ kommt nie dran.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-break-2',
            kind: 'predict',
            title: 'break in der inneren Schleife',
            prompt: 'Was gibt das Skript aus?',
            code: `for a in 1 2; do
  for b in x y z; do
    [[ $b == y ]] && break
    echo "$a$b"
  done
done`,
            options: ['1x\n2x', '1x', '1x\n1z\n2x\n2z', '1x\n1y\n2x\n2y'],
            expected: '1x\n2x',
            hints: ['`break` verlässt nur die Schleife, in der es steht.'],
            explanation:
              'Bei `b=y` bricht die **innere** Schleife ab. Die äußere läuft weiter mit `a=2`, und die innere startet wieder bei `x`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-break-3',
            kind: 'script',
            title: 'Erster Fehler im Log',
            fileName: 'erster-fehler.sh',
            prompt: `Schreibe \`erster-fehler.sh\`: Es liest \`log.txt\` Zeile für Zeile. Bei der ersten Zeile, die \`ERROR\` enthält, gibt es \`Erster Fehler in Zeile <nr>: <zeile>\` aus und hört mit \`break\` auf zu lesen.

Gibt es keine solche Zeile, gibt es \`Kein Fehler gefunden.\` aus und endet mit Exit-Code \`1\`.`,
            setup: { files: { 'log.txt': 'INFO Start\nWARN Platz knapp\nERROR Datei fehlt\nERROR Abbruch\n' } },
            starter: `#!/bin/bash
while IFS= read -r zeile; do
  if [[ $zeile == *ERROR* ]]; then
    echo "$zeile"
  fi
done < log.txt
`,
            solution: `#!/bin/bash
nr=0
gefunden=0
while IFS= read -r zeile; do
  nr=$(( nr + 1 ))
  if [[ $zeile == *ERROR* ]]; then
    echo "Erster Fehler in Zeile $nr: $zeile"
    gefunden=1
    break
  fi
done < log.txt

if (( gefunden == 0 )); then
  echo "Kein Fehler gefunden."
  exit 1
fi
`,
            tests: [
              { name: 'Fehler in Zeile 3', expectStdout: 'Erster Fehler in Zeile 3: ERROR Datei fehlt', expectExit: 0 },
              {
                name: 'sauberes Log',
                setup: { files: { 'log.txt': 'INFO Start\nINFO Ende\n' } },
                expectStdout: 'Kein Fehler gefunden.',
                expectExit: 1,
              },
            ],
            requires: [{ pattern: '\\bbreak\\b', message: 'Beende die Schleife mit break.' }],
            hints: [
              'Zähle die Zeilen mit `nr=$(( nr + 1 ))` und merke dir in einer Variable, ob du etwas gefunden hast.',
              'Nach `done < log.txt`: `if (( gefunden == 0 )); then echo …; exit 1; fi`',
            ],
            explanation:
              '`break` spart Arbeit: Der Rest der Datei wird nicht mehr gelesen. Die Merkvariable `gefunden` sagt dir nach der Schleife, ob sie durch `break` oder durch das Dateiende geendet hat.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u05-l6',
      title: 'Über Argumente laufen: "$@" und shift',
      blocks: [
        {
          type: 'compare',
          items: [
            {
              label: '"$@"',
              code: 'for a in "$@"; do echo "[$a]"; done',
              tone: 'ok',
              md: 'Jedes Argument genau ein Durchlauf: `[Max Muster]` `[Anna]`. **Fast immer richtig.**',
            },
            {
              label: '$@ ohne Anführungszeichen',
              code: 'for a in $@; do echo "[$a]"; done',
              tone: 'err',
              md: 'Wird an Leerzeichen zerlegt: `[Max]` `[Muster]` `[Anna]`.',
            },
            {
              label: '"$*"',
              code: 'for a in "$*"; do echo "[$a]"; done',
              tone: 'warn',
              md: 'Alle Argumente als **ein** Text: `[Max Muster Anna]`.',
            },
          ],
        },
        {
          type: 'text',
          md: 'Aufruf in allen drei Fällen: `bash skript.sh "Max Muster" Anna`. Für Schleifen über Argumente gibt es außerdem eine Kurzform: `for a; do` bedeutet dasselbe wie `for a in "$@"; do`.',
        },
        {
          type: 'trace',
          title: 'shift schiebt die Argumente nach links',
          args: ['a', 'b', 'c'],
          code: `while (( $# > 0 )); do
  echo "Argument: $1"
  shift
done`,
          steps: [
            { line: 1, note: 'Aufruf mit `a b c`: 3 Argumente → weiter.', vars: { '$1': 'a', '$#': '3' } },
            { line: 2, note: 'Erstes Argument ausgeben.', vars: { '$1': 'a', '$#': '3' }, out: 'Argument: a' },
            { line: 3, note: 'shift: `a` fällt weg, `b` rutscht auf `$1`.', vars: { '$1': 'b', '$#': '2' }, out: 'Argument: a' },
            { line: 2, note: 'Ausgabe.', vars: { '$1': 'b', '$#': '2' }, out: 'Argument: a\nArgument: b' },
            { line: 3, note: 'shift.', vars: { '$1': 'c', '$#': '1' }, out: 'Argument: a\nArgument: b' },
            { line: 2, note: 'Ausgabe.', vars: { '$1': 'c', '$#': '1' }, out: 'Argument: a\nArgument: b\nArgument: c' },
            { line: 3, note: 'shift: Jetzt ist nichts mehr übrig.', vars: { '$1': '', '$#': '0' }, out: 'Argument: a\nArgument: b\nArgument: c' },
            { line: 1, note: '0 > 0 ist falsch → Ende.', vars: { '$1': '', '$#': '0' }, out: 'Argument: a\nArgument: b\nArgument: c' },
          ],
        },
        {
          type: 'table',
          head: ['Ausdruck', 'Bedeutung'],
          rows: [
            ['`$#`', 'Anzahl der (verbleibenden) Argumente'],
            ['`"$@"`', 'alle Argumente, jedes einzeln geschützt'],
            ['`shift`', 'erstes Argument entfernen, die anderen rücken nach'],
            ['`shift 2`', 'die ersten zwei entfernen'],
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Wann shift?',
          md: '`for a in "$@"` reicht, wenn alle Argumente gleich behandelt werden. `while … shift` brauchst du, wenn ein Argument das nächste beeinflusst – etwa eine Option `-n NAME`, die einen Wert mitbringt.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-args-1',
            kind: 'predict',
            title: 'Mit und ohne Anführungszeichen',
            prompt: 'Das Skript wird mit `bash skript.sh "Max Muster" Anna` aufgerufen. Was gibt es aus?',
            args: ['Max Muster', 'Anna'],
            code: `for a in "$@"; do echo "<$a>"; done
for a in $@; do echo "[$a]"; done`,
            expected: '<Max Muster>\n<Anna>\n[Max]\n[Muster]\n[Anna]',
            hints: ['Die erste Schleife schützt die Argumente, die zweite nicht.'],
            explanation: '`"$@"` liefert zwei Elemente. Ohne Anführungszeichen wird „Max Muster“ an der Leerstelle zerlegt – drei Durchläufe.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-args-2',
            kind: 'predict',
            title: 'Wohin rutscht was?',
            prompt: 'Das Skript wird mit `bash skript.sh a b c d` aufgerufen. Was gibt es aus?',
            args: ['a', 'b', 'c', 'd'],
            code: `echo "$# Argumente"
shift
echo "jetzt $#, erstes: $1"
shift 2
echo "jetzt $#, erstes: $1"`,
            expected: '4 Argumente\njetzt 3, erstes: b\njetzt 1, erstes: d',
            hints: ['Jedes `shift` entfernt vorn, `shift 2` gleich zwei.'],
            explanation: 'Nach `shift` bleiben `b c d`, nach `shift 2` nur noch `d`. `$#` zählt immer die verbleibenden Argumente.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-args-3',
            kind: 'script',
            title: 'Alle begrüßen',
            fileName: 'gruesse.sh',
            prompt:
              'Schreibe `gruesse.sh`: Für jedes Argument gibt es `Hallo, <name>!` aus. Namen mit Leerzeichen bleiben zusammen. Ohne Argumente gibt es `Niemand da.` aus.',
            starter: `#!/bin/bash
for name in $@; do
  echo "Hallo, $name!"
done
`,
            solution: `#!/bin/bash
if (( $# == 0 )); then
  echo "Niemand da."
fi
for name in "$@"; do
  echo "Hallo, $name!"
done
`,
            tests: [
              { name: 'zwei Namen', args: ['Anna', 'Ben'], expectStdout: 'Hallo, Anna!\nHallo, Ben!', expectExit: 0 },
              { name: 'Name mit Leerzeichen', args: ['Max Muster', 'Lea'], expectStdout: 'Hallo, Max Muster!\nHallo, Lea!', expectExit: 0 },
              { name: 'niemand', args: [], expectStdout: 'Niemand da.', expectExit: 0 },
            ],
            requires: [{ pattern: '\\bfor\\b', message: 'Verwende eine for-Schleife.' }],
            hints: ['Prüfe `$#` auf 0.', 'Die Schleife braucht `"$@"` **mit** Anführungszeichen.'],
            explanation: 'Nur `"$@"` hält „Max Muster“ zusammen. Ohne Argumente läuft die Schleife gar nicht – deshalb der eigene Hinweis vorher.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-args-pre',
            kind: 'predict',
            title: 'Eine Option mit Wert',
            prompt:
              'Die Schleife schaut immer nur auf `$1`. Die Option `-n` bringt einen Wert mit, der in `$2` steht. Das Skript wird mit `bash skript.sh eins -n Ada zwei` aufgerufen. Was gibt es aus?',
            args: ['eins', '-n', 'Ada', 'zwei'],
            code: `name="niemand"
rest=""
while (( $# > 0 )); do
  case "$1" in
    -n)
      name="$2"
      shift
      ;;
    *)
      rest="$rest $1"
      ;;
  esac
  shift
done
echo "Name: $name"
echo "Rest:$rest"`,
            options: [
              'Name: Ada\nRest: eins zwei',
              'Name: Ada\nRest: eins Ada zwei',
              'Name: niemand\nRest: eins -n Ada zwei',
              'Name: Ada\nRest: zwei',
            ],
            expected: 'Name: Ada\nRest: eins zwei',
            hints: [
              'Spiel die Durchläufe durch und schreib nach jedem `shift` auf, was in `$1` steht.',
              'Bei `-n` laufen **zwei** `shift`: eines im Zweig, eines am Ende der Schleife. Damit fallen `-n` und `Ada` weg.',
            ],
            explanation:
              '1. Durchlauf: `$1` ist `eins` → landet in `rest`, ein `shift`. 2. Durchlauf: `$1` ist `-n` → `name` wird `$2`, also `Ada`. Das `shift` im Zweig und das am Schleifenende entfernen `-n` **und** `Ada`. 3. Durchlauf: `zwei` → `rest`. Ohne das innere `shift` käme `Ada` als eigenes Argument noch einmal dran und stünde fälschlich im Rest.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-args-4',
            kind: 'script',
            title: 'Optionen auswerten',
            fileName: 'hallo.sh',
            prompt: `Schreibe \`hallo.sh\`, das Optionen mit einer while-Schleife und \`shift\` auswertet:

- \`-n NAME\` legt den Namen fest (Standard: \`Welt\`).
- \`-v\` schaltet den ausführlichen Modus ein: Dann erscheint vor dem Gruß die Zeile \`[info] Name ist <name>\`.
- Jede andere Angabe führt zu \`Unbekannte Option: <angabe>\` und Exit-Code \`2\`.

Am Ende gibt das Skript \`Hallo <name>\` aus.`,
            starter: `#!/bin/bash
name="Welt"
echo "Hallo $name"
`,
            solution: `#!/bin/bash
name="Welt"
ausfuehrlich=0

while (( $# > 0 )); do
  case "$1" in
    -n)
      name="$2"
      shift
      ;;
    -v)
      ausfuehrlich=1
      ;;
    *)
      echo "Unbekannte Option: $1"
      exit 2
      ;;
  esac
  shift
done

if (( ausfuehrlich == 1 )); then
  echo "[info] Name ist $name"
fi
echo "Hallo $name"
`,
            tests: [
              { name: 'ohne Optionen', args: [], expectStdout: 'Hallo Welt', expectExit: 0 },
              { name: '-n Anna', args: ['-n', 'Anna'], expectStdout: 'Hallo Anna', expectExit: 0 },
              { name: '-v -n Ben', args: ['-v', '-n', 'Ben'], expectStdout: '[info] Name ist Ben\nHallo Ben', expectExit: 0 },
              { name: '-n Ben -v', args: ['-n', 'Ben', '-v'], expectStdout: '[info] Name ist Ben\nHallo Ben', expectExit: 0 },
              { name: 'unbekannt', args: ['-x'], expectStdout: 'Unbekannte Option: -x', expectExit: 2 },
            ],
            requires: [
              { pattern: '\\bshift\\b', message: 'Verwende shift.' },
              { pattern: '\\bwhile\\b', message: 'Verwende eine while-Schleife.' },
            ],
            hints: [
              'Gerüst: `while (( $# > 0 )); do case "$1" in … esac; shift; done`',
              'Bei `-n` steht der Name in `$2`. Nach dem Übernehmen brauchst du ein **zusätzliches** `shift`.',
            ],
            explanation:
              'Die Schleife schaut immer nur auf `$1`. Nach jeder Option schiebt `shift` weiter. Bei `-n` gehört das nächste Wort zur Option, deshalb wird es mit einem zweiten `shift` „verbraucht“. Die Ausgabe kommt erst nach der Schleife – so ist die Reihenfolge der Optionen egal.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u05-l7',
      title: 'Praxis',
      blocks: [
        {
          type: 'cards',
          columns: 3,
          items: [
            { icon: '🔢', title: 'Wie oft?', md: 'Feste Anzahl → `for` mit `{a..b}`, `seq` oder C-Stil.' },
            { icon: '📄', title: 'Pro Zeile?', md: 'Datei oder Eingabe → `while IFS= read -r`.' },
            { icon: '⏳', title: 'Bis etwas passiert?', md: 'Unbekannte Anzahl → `while`/`until` mit Abbruchbedingung.' },
          ],
        },
        {
          type: 'text',
          md: 'Wähle für jede Aufgabe die passende Schleifenart. Achte auf Anführungszeichen und darauf, dass jede Schleife sicher endet.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-praxis-1',
            kind: 'script',
            title: 'Einmaleins-Tabelle',
            fileName: 'einmaleins.sh',
            prompt:
              "Schreibe `einmaleins.sh`: Es gibt für die Zahl `n` aus `$1` eine `n × n`-Tabelle aus. Jede Zahl erscheint mit `printf '%4d'`, nach jeder Tabellenzeile folgt ein Zeilenumbruch. Verwende zwei verschachtelte Schleifen.",
            starter: `#!/bin/bash
n=$1
for (( z=1; z<=n; z++ )); do
  printf '%4d' "$z"
done
echo
`,
            solution: `#!/bin/bash
n=$1
for (( z=1; z<=n; z++ )); do
  for (( s=1; s<=n; s++ )); do
    printf '%4d' $(( z * s ))
  done
  echo
done
`,
            tests: [
              { name: 'n=3', args: ['3'], expectStdout: '   1   2   3\n   2   4   6\n   3   6   9', expectExit: 0 },
              {
                name: 'n=4',
                args: ['4'],
                expectStdout: '   1   2   3   4\n   2   4   6   8\n   3   6   9  12\n   4   8  12  16',
                expectExit: 0,
              },
            ],
            requires: [{ pattern: 'for[\\s\\S]*for', message: 'Verwende zwei verschachtelte Schleifen.' }],
            hints: [
              'Außen die Zeilen `z`, innen die Spalten `s`.',
              'Innen: `printf \'%4d\' $(( z * s ))`. Nach der inneren Schleife: `echo`.',
            ],
            explanation:
              'Die innere Schleife schreibt eine ganze Zeile ohne Umbruch, das `echo` nach ihrem `done` schließt die Zeile ab. Dann startet die äußere Schleife die nächste Zeile.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-praxis-2',
            kind: 'script',
            title: 'Log-Statistik',
            fileName: 'logstat.sh',
            prompt: `Schreibe \`logstat.sh\`: Es liest die Log-Datei aus \`$1\` Zeile für Zeile und zählt, wie viele Zeilen mit \`INFO\`, \`WARN\` und \`ERROR\` beginnen. Ausgabe:

\`\`\`
INFO: <anzahl>
WARN: <anzahl>
ERROR: <anzahl>
\`\`\`

Gibt es die Datei nicht, gib \`Datei fehlt: <name>\` aus und beende mit Exit-Code \`1\`.`,
            setup: {
              files: {
                'app.log': 'INFO Start\nINFO Verbinde\nWARN Langsam\nERROR Zeitüberschreitung\nINFO Neuer Versuch\nERROR Aufgegeben\n',
                'leer.log': '',
              },
            },
            starter: `#!/bin/bash
datei="$1"
echo "INFO: 0"
echo "WARN: 0"
echo "ERROR: 0"
`,
            solution: `#!/bin/bash
datei="$1"

if [[ ! -f $datei ]]; then
  echo "Datei fehlt: $datei"
  exit 1
fi

info=0
warn=0
error=0
while IFS= read -r zeile; do
  case "$zeile" in
    INFO*) (( info += 1 )) ;;
    WARN*) (( warn += 1 )) ;;
    ERROR*) (( error += 1 )) ;;
  esac
done < "$datei"

echo "INFO: $info"
echo "WARN: $warn"
echo "ERROR: $error"
`,
            tests: [
              { name: 'app.log', args: ['app.log'], expectStdout: 'INFO: 3\nWARN: 1\nERROR: 2', expectExit: 0 },
              { name: 'leeres Log', args: ['leer.log'], expectStdout: 'INFO: 0\nWARN: 0\nERROR: 0', expectExit: 0 },
              { name: 'fehlende Datei', args: ['nichts.log'], expectStdout: 'Datei fehlt: nichts.log', expectExit: 1 },
            ],
            requires: [{ pattern: 'read\\s+-r', message: 'Lies die Datei mit while IFS= read -r.' }],
            hints: [
              'Drei Zähler auf 0 setzen, dann `while IFS= read -r zeile; do … done < "$datei"`.',
              'Im Körper passt ein `case` mit den Mustern `INFO*)`, `WARN*)`, `ERROR*)`.',
            ],
            explanation:
              'Weil die Datei mit `<` umgeleitet wird, laufen Schleife und Zähler in derselben Shell – die Werte sind nach `done` noch da. `case` mit `INFO*` prüft nur den Zeilenanfang.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-praxis-3',
            kind: 'script',
            title: 'Größte Zahl',
            fileName: 'max.sh',
            prompt:
              'Schreibe `max.sh`: Es bekommt beliebig viele ganze Zahlen als Argumente und gibt `Maximum: <zahl>` aus. Ohne Argumente: `Keine Zahlen angegeben.` und Exit-Code `1`.',
            starter: `#!/bin/bash
echo "Maximum: $1"
`,
            solution: `#!/bin/bash
if (( $# == 0 )); then
  echo "Keine Zahlen angegeben."
  exit 1
fi

max=$1
for zahl in "$@"; do
  if (( zahl > max )); then
    max=$zahl
  fi
done
echo "Maximum: $max"
`,
            tests: [
              { name: '3 17 5', args: ['3', '17', '5'], expectStdout: 'Maximum: 17', expectExit: 0 },
              { name: 'negative Zahlen', args: ['-4', '-2', '-9'], expectStdout: 'Maximum: -2', expectExit: 0 },
              { name: 'eine Zahl', args: ['42'], expectStdout: 'Maximum: 42', expectExit: 0 },
              { name: 'ohne Zahlen', args: [], expectStdout: 'Keine Zahlen angegeben.', expectExit: 1 },
            ],
            requires: [{ pattern: '\\bfor\\b|\\bwhile\\b', message: 'Verwende eine Schleife.' }],
            hints: [
              'Starte mit dem ersten Argument als bisherigem Maximum.',
              'In der Schleife: `if (( zahl > max )); then max=$zahl; fi`',
            ],
            explanation:
              'Das Maximum mit dem ersten Wert zu starten (statt mit 0) ist wichtig: Sonst käme bei lauter negativen Zahlen fälschlich 0 heraus.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u05-praxis-4',
            kind: 'terminal',
            title: 'Eingang sichern',
            prompt:
              'Im Ordner `eingang` liegen Dateien. Lege den Ordner `sicherung` an und kopiere mit einer for-Schleife jede `.txt`-Datei aus `eingang` dorthin – mit dem Präfix `alt-`, also z. B. `eingang/a.txt` → `sicherung/alt-a.txt`. Andere Dateien bleiben, wo sie sind.',
            setup: { files: { 'eingang/a.txt': 'A\n', 'eingang/b.txt': 'B\n', 'eingang/foto.png': 'PNG\n' } },
            hints: [
              '`basename "$f"` macht aus `eingang/a.txt` den Namen `a.txt`.',
              'mkdir sicherung, dann: for f in eingang/*.txt; do cp "$f" "sicherung/alt-$(basename "$f")"; done',
            ],
            checks: [
              { label: 'sicherung/alt-a.txt', type: 'fileContains', path: 'sicherung/alt-a.txt', text: 'A' },
              { label: 'sicherung/alt-b.txt', type: 'fileContains', path: 'sicherung/alt-b.txt', text: 'B' },
              { label: 'kein Bild kopiert', type: 'notExists', path: 'sicherung/alt-foto.png' },
              { label: 'for-Schleife verwendet', type: 'commandUsed', pattern: '\\bfor\\b' },
            ],
            solution: ['mkdir sicherung', 'for f in eingang/*.txt; do cp "$f" "sicherung/alt-$(basename "$f")"; done'],
            explanation:
              'Der Glob `eingang/*.txt` liefert Pfade mit Ordnernamen. `basename` entfernt den Ordner, damit du das Präfix davor setzen kannst. Alternative ohne Zusatzprogramm: `${f##*/}`.',
          },
        },
      ],
    },
  ],
};
