import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u04',
  number: 4,
  title: 'Exit-Codes & Bedingungen',
  subtitle: 'Skripte, die Entscheidungen treffen: $?, && und ||, if, [[ ]], (( )) und case',
  icon: '🚦',
  color: 'orange',
  minutes: 70,
  lessons: [
    // ------------------------------------------------------------------
    {
      id: 'u04-l1',
      title: 'Exit-Codes: Hat es geklappt?',
      blocks: [
        {
          type: 'diagram',
          name: 'exit-codes',
          caption: 'Jeder Befehl meldet beim Beenden eine Zahl: 0 heißt Erfolg, alles andere Fehler.',
        },
        {
          type: 'text',
          md: 'Jeder Befehl endet mit einem **Exit-Code** (auch Rückgabewert oder Status): einer Zahl von 0 bis 255. `0` bedeutet Erfolg, jede andere Zahl einen Fehler oder ein „Nein“. Die Shell merkt sich den Code des zuletzt ausgeführten Befehls in der Spezialvariablen `$?`.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Neu: grep',
          md: '`grep muster datei` sucht in der Datei nach Zeilen, die das Muster enthalten, und gibt sie aus. Mit `-q` („quiet“) gibt es nichts aus, sondern meldet nur über den Exit-Code, ob es etwas gefunden hat. Mehr zu `grep` folgt in Einheit 7.',
        },
        {
          type: 'terminalDemo',
          title: 'Exit-Codes sichtbar machen',
          setup: { files: { 'notizen.txt': 'Linux lernen\n' } },
          steps: [
            { cmd: 'ls notizen.txt', out: 'notizen.txt' },
            { cmd: 'echo $?', out: '0' },
            { cmd: 'ls fehlt.txt', out: "ls: cannot access 'fehlt.txt': No such file or directory" },
            { cmd: 'echo $?', out: '2' },
            { cmd: 'grep -q Mars notizen.txt' },
            { cmd: 'echo $?', out: '1' },
          ],
        },
        {
          type: 'table',
          head: ['Code', 'Bedeutung', 'Beispiel'],
          rows: [
            ['`0`', 'Erfolg', '`ls` hat die Datei gefunden'],
            ['`1`', 'Allgemeiner Fehler oder „nein“', '`grep` findet keinen Treffer, `false`'],
            ['`2`', 'Falsche Benutzung oder schwerer Fehler (je nach Programm)', 'ungültige Option, `ls` mit fehlender Datei'],
            ['`126`', 'Datei gefunden, aber nicht ausführbar', '`./skript.sh` ohne x-Recht'],
            ['`127`', 'Befehl nicht gefunden', 'Tippfehler wie `ehco hallo`'],
            ['`130`', 'Mit Strg+C abgebrochen', '128 + Signalnummer 2'],
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: '$? ist flüchtig',
          md: 'Jeder Befehl überschreibt `$?` – auch `echo`. Brauchst du den Code später noch, speichere ihn sofort: `status=$?`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-grepq-1',
            kind: 'terminal',
            title: 'grep -q fragen lassen',
            prompt:
              'In `planeten.txt` stehen die Zeilen `Merkur`, `Venus`, `Erde` und `Mars`. Frag mit `grep -q`, ob „Mars“ darin vorkommt, und lass dir direkt danach den Exit-Code zeigen. Mach dasselbe mit „Pluto“.\n\nTippe beides jeweils in **eine** Zeile: Ein `;` trennt zwei Befehle, die nacheinander laufen – z. B. `grep -q Mars planeten.txt; echo $?`.',
            setup: { files: { 'planeten.txt': 'Merkur\nVenus\nErde\nMars\n' } },
            hints: [
              '`grep -q` gibt selbst nichts aus. Die Antwort steckt nur in `$?`.',
              '`grep -q Mars planeten.txt; echo $?` und danach `grep -q Pluto planeten.txt; echo $?`',
            ],
            checks: [
              {
                label: 'grep -q Mars …; echo $?',
                type: 'commandUsed',
                pattern: 'grep\\s+-q\\s+"?Mars"?\\s+planeten\\.txt\\s*;\\s*echo\\s+"?\\$\\?',
              },
              {
                label: 'grep -q Pluto …; echo $?',
                type: 'commandUsed',
                pattern: 'grep\\s+-q\\s+"?Pluto"?\\s+planeten\\.txt\\s*;\\s*echo\\s+"?\\$\\?',
              },
              { label: 'Ausgabe zeigt 0 (Treffer)', type: 'outputContains', text: '0' },
              { label: 'Ausgabe zeigt 1 (kein Treffer)', type: 'outputContains', text: '1' },
            ],
            solution: ['grep -q Mars planeten.txt; echo $?', 'grep -q Pluto planeten.txt; echo $?'],
            explanation:
              '„Mars“ steht in der Datei → grep meldet Erfolg, `$?` ist `0`. „Pluto“ fehlt → `1`. Das `echo $?` muss **direkt** nach `grep` kommen, sonst zeigt `$?` schon den Code eines anderen Befehls. Genau diese 0 oder 1 werten später `&&`, `||` und `if` aus.',
          },
        },
        { type: 'heading', text: 'Eigene Exit-Codes mit exit' },
        {
          type: 'code',
          title: 'fehler.sh',
          code: `#!/bin/bash
# Endet immer mit Exit-Code 3
echo "Ich melde einen Fehler."
exit 3
echo "Diese Zeile läuft nie."`,
        },
        {
          type: 'terminalDemo',
          setup: {
            files: { 'fehler.sh': '#!/bin/bash\n# Endet immer mit Exit-Code 3\necho "Ich melde einen Fehler."\nexit 3\necho "Diese Zeile läuft nie."\n' },
            executable: ['fehler.sh'],
          },
          steps: [
            { cmd: './fehler.sh', out: 'Ich melde einen Fehler.' },
            { cmd: 'echo $?', out: '3' },
          ],
        },
        {
          type: 'text',
          md: '`exit n` beendet das Skript sofort mit dem Code `n`. Ohne `exit` endet ein Skript mit dem Exit-Code seines letzten Befehls.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-exit-1',
            kind: 'quiz',
            title: 'grep ohne Treffer',
            prompt: 'Was steht in `$?`, nachdem `grep` in einer vorhandenen Datei **keinen** Treffer gefunden hat?',
            options: ['`0`', '`1`', '`2`', '`127`'],
            answer: 1,
            hints: ['grep beantwortet eine Ja/Nein-Frage: „Kommt das Muster vor?“'],
            explanation:
              '`grep` liefert `0`, wenn es mindestens einen Treffer gibt, `1` bei keinem Treffer und `2` bei einem echten Fehler, etwa wenn die Datei fehlt. Genau diese Unterscheidung macht grep so nützlich in Bedingungen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-exit-2',
            kind: 'predict',
            title: 'Wer überschreibt $?',
            prompt: 'Die Datei `gruss.txt` enthält die Zeile `Hallo Welt`. Was gibt dieses Skript aus?',
            setup: { files: { 'gruss.txt': 'Hallo Welt\n' } },
            code: `grep -q Welt gruss.txt
echo $?
grep -q Mars gruss.txt
echo $?
echo $?`,
            expected: '0\n1\n0',
            hints: [
              '`-q` heißt „quiet“: grep gibt nichts aus, setzt aber den Exit-Code.',
              'Das letzte `echo $?` zeigt den Code des vorherigen `echo`.',
            ],
            explanation:
              '„Welt“ steht in der Datei → `0`. „Mars“ nicht → `1`. Das zweite `echo` selbst war erfolgreich, darum zeigt das letzte `echo $?` wieder `0`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-exit-3',
            kind: 'terminal',
            title: 'Ein Skript mit eigenem Exit-Code',
            prompt:
              'Erstelle ein Skript `fehler.sh`, das mit Exit-Code `3` endet. Mach es ausführbar, führe es aus und lass dir danach mit `echo $?` den Exit-Code anzeigen.',
            hints: [
              'Ohne Editor entsteht die Datei mit `echo` und Umleitungen (`>` und `>>`) – wie in Einheit 2.',
              "`echo '#!/bin/bash' > fehler.sh` und `echo 'exit 3' >> fehler.sh`, dann `chmod +x fehler.sh`.",
              'Danach: `./fehler.sh` und sofort `echo $?`.',
            ],
            checks: [
              { label: 'fehler.sh enthält „exit 3“', type: 'fileContains', path: 'fehler.sh', text: 'exit 3' },
              { label: 'fehler.sh ist ausführbar', type: 'executable', path: 'fehler.sh' },
              { label: 'Skript ausgeführt', type: 'commandUsed', pattern: '^\\s*(\\./|bash\\s+(\\./)?)fehler\\.sh\\s*$' },
              { label: 'Exit-Code mit echo $? angezeigt', type: 'commandUsed', pattern: '^\\s*echo\\s+"?\\$\\?"?\\s*$' },
              { label: 'Ausgabe zeigt 3', type: 'outputContains', text: '3' },
            ],
            solution: ["echo '#!/bin/bash' > fehler.sh", "echo 'exit 3' >> fehler.sh", 'chmod +x fehler.sh', './fehler.sh', 'echo $?'],
            explanation:
              '`exit 3` beendet das Skript mit dem Code 3. Die aufrufende Shell legt ihn in `$?` ab – aber nur bis zum nächsten Befehl.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-exit-4',
            kind: 'match',
            title: 'Codes zuordnen',
            prompt: 'Ordne jedem Exit-Code seine übliche Bedeutung zu.',
            pairs: [
              { left: '0', right: 'Erfolg' },
              { left: '1', right: 'Allgemeiner Fehler oder „nein“' },
              { left: '2', right: 'Falsche Benutzung, z. B. ungültige Option' },
              { left: '126', right: 'Datei gefunden, aber nicht ausführbar' },
              { left: '127', right: 'Befehl nicht gefunden' },
            ],
            hints: ['Die Codes ab 126 setzt die Shell selbst, nicht das Programm.'],
            explanation:
              'Nur `0` ist „gut“. Die Bedeutung von 1 und 2 legt jedes Programm selbst fest, die Codes 126 und 127 meldet die Shell, wenn sie ein Programm gar nicht erst starten kann.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u04-l2',
      title: '&& und ||: Befehle verketten',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '▶️', title: 'Befehl 1', text: 'läuft immer und liefert einen Exit-Code' },
            { icon: '✅', title: 'Code 0?', text: 'Dann läuft der Befehl nach `&&`' },
            { icon: '❌', title: 'Code ≠ 0?', text: 'Dann läuft der Befehl nach `||`' },
          ],
        },
        {
          type: 'compare',
          items: [
            {
              label: '&& – „und dann“',
              code: 'mkdir backup && cp notizen.txt backup/',
              tone: 'ok',
              md: '`cp` läuft nur, wenn `mkdir` erfolgreich war.',
            },
            {
              label: '|| – „sonst“',
              code: 'grep -q root /etc/passwd || echo "Kein root?"',
              tone: 'warn',
              md: '`echo` läuft nur, wenn `grep` scheitert.',
            },
            {
              label: '; – „egal wie“',
              code: 'mkdir backup ; cp notizen.txt backup/',
              tone: 'neutral',
              md: '`cp` läuft immer, auch wenn `mkdir` fehlschlägt.',
            },
          ],
        },
        {
          type: 'text',
          md: '`&&` und `||` werten den Exit-Code des linken Befehls aus. So entstehen kurze Bedingungen in einer Zeile: `befehl && echo "ok" || echo "Fehler"`. Die Shell liest die Kette von links nach rechts.',
        },
        {
          type: 'trace',
          title: 'Eine Kette Schritt für Schritt',
          setup: { files: { 'gruss.txt': 'Hallo Welt\n' } },
          code: `grep -q Welt gruss.txt && echo "gefunden" || echo "nicht da"
grep -q Mars gruss.txt && echo "gefunden" || echo "nicht da"`,
          steps: [
            {
              line: 1,
              note: 'grep findet „Welt“ → Code 0 → der Befehl nach `&&` läuft. `echo` liefert ebenfalls 0, also wird `||` übersprungen.',
              out: 'gefunden',
            },
            {
              line: 2,
              note: 'grep findet „Mars“ nicht → Code 1 → `&&` wird übersprungen, `||` greift.',
              out: 'gefunden\nnicht da',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Kein echtes if/else',
          md: 'Bei `a && b || c` läuft `c` auch dann, wenn `b` scheitert. Für einfache Ausgaben ist das harmlos. Für alles Wichtige nimmst du `if` – das kommt in der nächsten Lektion.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-undoder-1',
            kind: 'predict',
            title: 'Wer darf laufen?',
            prompt: '`true` liefert immer 0, `false` immer 1. Was gibt das Skript aus?',
            code: `true && echo "eins"
false && echo "zwei"
false || echo "drei"
true || echo "vier"`,
            expected: 'eins\ndrei',
            hints: ['`&&` braucht links einen Erfolg, `||` einen Fehlschlag.'],
            explanation:
              '`eins`: links Erfolg, also läuft `&&`. `zwei`: links Fehlschlag, `&&` wird übersprungen. `drei`: links Fehlschlag, also läuft `||`. `vier`: links Erfolg, `||` wird übersprungen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-undoder-2',
            kind: 'terminal',
            title: 'Sicher sichern',
            prompt:
              'Lege in **einer** Zeile den Ordner `backup` an und kopiere – nur wenn das geklappt hat – die Datei `notizen.txt` hinein.',
            setup: { files: { 'notizen.txt': 'Einkaufen\nSport\n' } },
            hints: ['Zwei Befehle, verbunden mit dem Operator für „und dann“.', '`mkdir backup && cp notizen.txt backup/`'],
            checks: [
              { label: 'backup/notizen.txt existiert', type: 'exists', path: 'backup/notizen.txt', kind: 'file' },
              { label: 'Mit && verkettet', type: 'commandUsed', pattern: '&&' },
            ],
            solution: ['mkdir backup && cp notizen.txt backup/'],
            explanation:
              'Schlägt `mkdir` fehl (z. B. weil der Name schon als Datei existiert), versucht `cp` es gar nicht erst. Mit `;` würde `cp` trotzdem laufen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-undoder-3',
            kind: 'script',
            title: 'Obst-Suche ohne if',
            fileName: 'suche.sh',
            prompt:
              'Schreibe `suche.sh`: Es prüft mit `grep -q`, ob das Wort aus `$1` in `obst.txt` vorkommt. Gib dann `Treffer: <Wort>` oder `Kein Treffer: <Wort>` aus. Nutze `&&` und `||`, kein `if`.',
            setup: { files: { 'obst.txt': 'Apfel\nBirne\nKirsche\n' } },
            starter: `#!/bin/bash
# Prüfe, ob "$1" in obst.txt steht
`,
            solution: `#!/bin/bash
# Prüfe, ob "$1" in obst.txt steht
grep -q "$1" obst.txt && echo "Treffer: $1" || echo "Kein Treffer: $1"
`,
            tests: [
              { name: 'Birne ist da', args: ['Birne'], expectStdout: 'Treffer: Birne', expectExit: 0 },
              { name: 'Mango fehlt', args: ['Mango'], expectStdout: 'Kein Treffer: Mango', expectExit: 0 },
            ],
            requires: [
              { pattern: '&&', message: 'Verwende &&.' },
              { pattern: '\\|\\|', message: 'Verwende ||.' },
            ],
            hints: [
              'Aufbau: `grep -q … obst.txt && echo … || echo …`',
              'Setze `"$1"` in Anführungszeichen.',
            ],
            explanation:
              'grep setzt nur den Exit-Code, `&&` und `||` entscheiden anhand dieses Codes, welches `echo` läuft. Weil `echo` praktisch nie scheitert, ist die Kette hier sicher.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u04-l3',
      title: 'if, elif und else',
      blocks: [
        { type: 'diagram', name: 'if-flow', caption: 'if prüft eine Bedingung nach der anderen; der erste Treffer gewinnt.' },
        {
          type: 'anatomy',
          title: 'Aufbau einer if-Anweisung',
          lines: true,
          parts: [
            {
              label: 'Bedingung',
              color: 'orange',
              code: 'if grep -q "ERROR" app.log; then',
              note: '`if` führt einen Befehl aus und schaut auf seinen Exit-Code. Code 0 → dieser Zweig läuft.',
            },
            { label: 'Dann-Zweig', color: 'green', code: '  echo "Fehler im Log!"', note: 'Eingerückt, damit man sieht, was dazugehört.' },
            {
              label: 'Weitere Bedingung',
              color: 'blue',
              code: 'elif grep -q "WARN" app.log; then',
              note: 'Wird nur geprüft, wenn alle Bedingungen davor falsch waren. Beliebig oft möglich.',
            },
            { label: 'Zweig', color: 'green', code: '  echo "Nur Warnungen."', note: 'Läuft, wenn die elif-Bedingung wahr ist.' },
            { label: 'Sonst-Zweig', color: 'gray', code: 'else\n  echo "Alles sauber."', note: 'Optional. Läuft, wenn keine Bedingung zutraf.' },
            { label: 'Ende', color: 'purple', code: 'fi', note: '`fi` ist `if` rückwärts und schließt den Block.' },
          ],
        },
        {
          type: 'text',
          md: 'Die Bedingung hinter `if` ist **ein ganz normaler Befehl**. `if` fragt nur: War sein Exit-Code 0? Darum passen Befehle wie `grep -q`, `mkdir` oder `cp` direkt hinter `if`. `then` muss in einer neuen Zeile oder hinter einem `;` stehen.',
        },
        {
          type: 'trace',
          title: 'Welcher Zweig läuft?',
          setup: { files: { 'app.log': 'INFO start\nWARN Speicher knapp\nINFO fertig\n' } },
          code: `if grep -q "ERROR" app.log; then
  echo "Fehler im Log!"
elif grep -q "WARN" app.log; then
  echo "Nur Warnungen."
else
  echo "Alles sauber."
fi`,
          steps: [
            { line: 1, note: 'app.log enthält kein „ERROR“ → grep liefert 1 → der erste Zweig wird übersprungen.' },
            { line: 3, note: 'app.log enthält „WARN“ → grep liefert 0 → dieser Zweig ist dran.' },
            { line: 4, note: 'Ausgabe. Danach springt die Shell direkt hinter `fi`; `else` wird nicht mehr angesehen.', out: 'Nur Warnungen.' },
            { line: 7, note: 'Ende des if-Blocks.', out: 'Nur Warnungen.' },
          ],
        },
        {
          type: 'compare',
          items: [
            {
              label: 'Befehl direkt prüfen',
              code: 'if mkdir archiv; then\n  echo "angelegt"\nfi',
              tone: 'ok',
              md: 'Kurz und klar: `if` wertet den Exit-Code von `mkdir` aus.',
            },
            {
              label: 'Umweg über $?',
              code: 'mkdir archiv\nif [[ $? -eq 0 ]]; then\n  echo "angelegt"\nfi',
              tone: 'warn',
              md: 'Funktioniert, ist aber länger und bricht, sobald jemand eine Zeile dazwischen einfügt. (`[[ … ]]` lernst du in der nächsten Lektion.)',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Verneinen mit !',
          md: '`if ! grep -q "root" /etc/passwd; then …` – das `!` dreht den Exit-Code um: Erfolg wird zu Fehlschlag und umgekehrt.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-if-1',
            kind: 'order',
            title: 'if in Reihenfolge',
            prompt: 'Bringe die Zeilen in die richtige Reihenfolge: Steht „ERROR“ in `app.log`, soll „Alarm“ erscheinen, sonst „Ruhe“.',
            lines: ['if grep -q "ERROR" app.log; then', '  echo "Alarm"', 'else', '  echo "Ruhe"', 'fi'],
            hints: ['Ein if-Block beginnt mit `if … then` und endet mit `fi`.'],
            explanation: 'Erst die Bedingung mit `then`, dann der Dann-Zweig, `else` mit dem Sonst-Zweig und zum Schluss `fi`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-if-2',
            kind: 'bug',
            title: 'Falsches Ende',
            prompt: 'Das Skript bricht mit einem Syntaxfehler ab. Klicke die fehlerhafte Zeile an.',
            code: `#!/bin/bash
datei="app.log"
if grep -q "ERROR" "$datei"; then
  echo "Fehler gefunden"
else
  echo "Alles gut"
done`,
            bugLines: [7],
            hints: ['Womit endet ein if-Block?'],
            explanation: '`done` beendet Schleifen. Ein if-Block endet mit `fi`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-if-3',
            kind: 'script',
            title: 'Bekannte Benutzer',
            fileName: 'kenne.sh',
            prompt:
              'Schreibe `kenne.sh`: Steht der Name aus `$1` als ganze Zeile in `benutzer.txt`, gib `<Name> ist bekannt.` aus. Sonst gib `<Name> ist unbekannt.` aus und beende das Skript mit Exit-Code `1`.\n\nMit der Option `-x` passt `grep` nur auf ganze Zeilen.',
            setup: { files: { 'benutzer.txt': 'anna\nben\ncarla\n' } },
            starter: `#!/bin/bash
# Prüfe, ob "$1" in benutzer.txt steht
echo "$1 ist bekannt."
`,
            solution: `#!/bin/bash
# Prüfe, ob "$1" in benutzer.txt steht
if grep -qx "$1" benutzer.txt; then
  echo "$1 ist bekannt."
else
  echo "$1 ist unbekannt."
  exit 1
fi
`,
            tests: [
              { name: 'anna ist bekannt', args: ['anna'], expectStdout: 'anna ist bekannt.', expectExit: 0 },
              { name: 'carla ist bekannt', args: ['carla'], expectStdout: 'carla ist bekannt.', expectExit: 0 },
              { name: 'zoe ist unbekannt', args: ['zoe'], expectStdout: 'zoe ist unbekannt.', expectExit: 1 },
              { name: 'Teilwort „an“ zählt nicht', args: ['an'], expectStdout: 'an ist unbekannt.', expectExit: 1 },
            ],
            requires: [{ pattern: '\\bif\\b', message: 'Verwende eine if-Anweisung.' }],
            hints: [
              'Nutze `grep` mit `-q` und `-x` direkt als Bedingung hinter `if`.',
              '`if grep -qx "$1" benutzer.txt; then … else … exit 1; fi`',
            ],
            explanation:
              'grep liefert den Exit-Code, den `if` auswertet. Ohne `-x` würde „an“ in „anna“ gefunden. `exit 1` signalisiert dem Aufrufer, dass die Prüfung negativ war.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u04-l4',
      title: 'Tests mit [[ ]]',
      blocks: [
        {
          type: 'anatomy',
          title: 'Ein Test ist auch nur ein Befehl',
          parts: [
            { label: 'if', color: 'orange', code: 'if', note: 'wertet den Exit-Code aus' },
            { label: 'Test öffnen', color: 'purple', code: '[[', note: 'Leerzeichen danach sind Pflicht!' },
            { label: 'Operator', color: 'blue', code: '-f', note: '„ist eine reguläre Datei“' },
            { label: 'Operand', color: 'green', code: '"$datei"', note: 'was geprüft wird' },
            { label: 'Test schließen', color: 'purple', code: ']]; then', note: 'Auch davor ein Leerzeichen.' },
          ],
        },
        {
          type: 'text',
          md: '`[[ … ]]` ist ein eingebauter **Test**: Er gibt nichts aus, sondern liefert Exit-Code 0 (wahr) oder 1 (falsch). Darum passt er hinter `if`, `&&` und `||`. Wichtig sind die Leerzeichen: `[[ -f datei ]]`, nicht `[[-f datei]]`.',
        },
        { type: 'heading', text: 'Dateien prüfen' },
        {
          type: 'table',
          head: ['Test', 'Wahr, wenn …'],
          rows: [
            ['`[[ -e pfad ]]`', 'der Pfad existiert (Datei oder Ordner)'],
            ['`[[ -f pfad ]]`', 'eine reguläre Datei ist'],
            ['`[[ -d pfad ]]`', 'ein Verzeichnis ist'],
            ['`[[ -s pfad ]]`', 'existiert und nicht leer ist (size > 0)'],
            ['`[[ -x pfad ]]`', 'ausführbar ist'],
            ['`[[ -r pfad ]]`', 'lesbar ist'],
          ],
        },
        { type: 'heading', text: 'Texte prüfen' },
        {
          type: 'table',
          head: ['Test', 'Wahr, wenn …'],
          rows: [
            ['`[[ -z $a ]]`', '`$a` leer ist (zero length)'],
            ['`[[ -n $a ]]`', '`$a` nicht leer ist'],
            ['`[[ $a == "ja" ]]`', '`$a` genau „ja“ ist'],
            ['`[[ $a != "ja" ]]`', '`$a` nicht „ja“ ist'],
            ['`[[ $a == *.txt ]]`', '`$a` auf das Muster passt (Muster **ohne** Anführungszeichen)'],
          ],
        },
        { type: 'heading', text: 'Zahlen prüfen' },
        {
          type: 'table',
          head: ['Test', 'Bedeutung', 'Merkhilfe'],
          rows: [
            ['`-eq`', 'gleich', '**eq**ual'],
            ['`-ne`', 'ungleich', '**n**ot **e**qual'],
            ['`-lt`', 'kleiner', '**l**ess **t**han'],
            ['`-le`', 'kleiner oder gleich', '**l**ess or **e**qual'],
            ['`-gt`', 'größer', '**g**reater **t**han'],
            ['`-ge`', 'größer oder gleich', '**g**reater or **e**qual'],
          ],
        },
        {
          type: 'callout',
          tone: 'danger',
          title: '< und > vergleichen Text',
          md: 'In `[[ ]]` vergleichen `<` und `>` **alphabetisch**: `[[ 10 < 9 ]]` ist wahr, weil „1“ vor „9“ kommt. Für Zahlen nimm `-lt`, `-gt` & Co. oder `(( ))` aus der nächsten Lektion.',
        },
        { type: 'heading', text: 'Verknüpfen' },
        {
          type: 'table',
          head: ['Ausdruck', 'Bedeutung'],
          rows: [
            ['`[[ -f $d && -s $d ]]`', 'beides muss wahr sein (und)'],
            ['`[[ $a == j || $a == ja ]]`', 'eins reicht (oder)'],
            ['`[[ ! -d $ordner ]]`', 'Gegenteil (nicht)'],
          ],
        },
        {
          type: 'compare',
          items: [
            {
              label: '[[ ]] – Bash',
              code: 'if [[ -f $datei && $name == *.txt ]]; then',
              tone: 'ok',
              md: 'Kein Word-Splitting bei Variablen, Muster mit `==`, `&&` und `||` direkt innen. Für Bash-Skripte die erste Wahl.',
            },
            {
              label: '[ ] – POSIX/alt',
              code: 'if [ -f "$datei" ] && [ "$name" = "x.txt" ]; then',
              tone: 'warn',
              md: '`[` ist ein eigener Befehl (`test`). Variablen **müssen** in Anführungszeichen, kein Mustervergleich, `&&` nur außen.',
            },
          ],
        },
        {
          type: 'trace',
          title: 'Ein Muster-Test mit elif',
          code: `datei="foto.jpg"
if [[ $datei == *.png ]]; then
  echo "PNG-Bild"
elif [[ $datei == *.jpg ]]; then
  echo "JPEG-Bild"
else
  echo "unbekannt"
fi`,
          steps: [
            { line: 1, note: 'Variable setzen.', vars: { datei: 'foto.jpg' } },
            { line: 2, note: '„foto.jpg“ endet nicht auf .png → falsch (Code 1).', vars: { datei: 'foto.jpg' } },
            { line: 4, note: '„foto.jpg“ passt auf `*.jpg` → wahr (Code 0).', vars: { datei: 'foto.jpg' } },
            { line: 5, note: 'Ausgabe, dann weiter hinter `fi`.', vars: { datei: 'foto.jpg' }, out: 'JPEG-Bild' },
          ],
        },
        {
          type: 'playground',
          title: 'Tests ausprobieren',
          md: 'Ein Test gibt nichts aus – hänge `&& echo wahr || echo falsch` an, um das Ergebnis zu sehen.',
          setup: { files: { 'bericht.txt': 'Quartal 4\n', 'leer.txt': '' }, dirs: ['fotos'] },
          suggestions: [
            '[[ -f bericht.txt ]] && echo wahr || echo falsch',
            '[[ -s leer.txt ]] && echo wahr || echo falsch',
            '[[ -d fotos ]] && echo wahr || echo falsch',
            '[[ 10 < 9 ]] && echo wahr || echo falsch',
            '[[ 10 -lt 9 ]] && echo wahr || echo falsch',
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-test-1',
            kind: 'match',
            title: 'Dateitests',
            prompt: 'Ordne jedem Test zu, wann er wahr ist.',
            pairs: [
              { left: '-e', right: 'Pfad existiert (egal was)' },
              { left: '-f', right: 'ist eine reguläre Datei' },
              { left: '-d', right: 'ist ein Verzeichnis' },
              { left: '-s', right: 'existiert und ist nicht leer' },
              { left: '-x', right: 'ist ausführbar' },
            ],
            hints: ['Die Buchstaben kommen von exists, file, directory, size, execute.'],
            explanation: '`-e` ist der allgemeinste Test. `-f` und `-d` unterscheiden Datei und Ordner, `-s` prüft zusätzlich die Größe, `-x` das Ausführrecht.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-test-2',
            kind: 'predict',
            title: 'Leere Variablen',
            prompt: 'Was gibt das Skript aus?',
            code: `name=""
ort="Berlin"
if [[ -z $name ]]; then
  echo "Name fehlt"
fi
if [[ -n $ort && $ort != "Hamburg" ]]; then
  echo "Ort: $ort"
fi`,
            expected: 'Name fehlt\nOrt: Berlin',
            hints: ['`-z` = leer, `-n` = nicht leer.'],
            explanation:
              '`$name` ist leer, also ist `-z` wahr. `$ort` ist nicht leer **und** ungleich „Hamburg“ – beide Teile sind wahr, also auch die Verknüpfung mit `&&`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-test-3',
            kind: 'quiz',
            title: 'Falscher Vergleich',
            prompt: 'Warum gibt `[[ 10 < 9 ]] && echo kleiner` das Wort „kleiner“ aus?',
            options: [
              '`<` vergleicht in `[[ ]]` Texte alphabetisch, und „1“ steht vor „9“.',
              '`<` ist in `[[ ]]` eine Umleitung, darum ist der Test immer wahr.',
              'Bash rechnet `10 < 9` als Zahl und erhält 1.',
              'Weil 10 in Bash als Oktalzahl gilt.',
            ],
            answer: 0,
            hints: ['Wie würde ein Wörterbuch „10“ und „9“ sortieren?'],
            explanation:
              'In `[[ ]]` sind `<` und `>` Textvergleiche. Zahlen vergleichst du mit `-lt`/`-gt` oder in `(( ))`. In `[ ]` (einfache Klammer) wäre `<` übrigens sogar eine Umleitung.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-test-4',
            kind: 'fill',
            title: 'Tests ergänzen',
            prompt: 'Ergänze die Operatoren: Erst prüfen, ob `$ordner` ein Verzeichnis ist, dann, ob `$alter` mindestens 18 ist.',
            code: `if [[ {{-d}} "$ordner" ]]; then
  echo "Ordner vorhanden"
fi
if [[ $alter {{-ge}} 18 ]]; then
  echo "volljährig"
fi`,
            hints: ['Verzeichnis: **d**irectory. Mindestens: **g**reater or **e**qual.'],
            explanation: '`-d` prüft auf ein Verzeichnis, `-ge` heißt „größer oder gleich“ – 18 selbst zählt also mit.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-test-5',
            kind: 'terminal',
            title: 'Nur anlegen, wenn nötig',
            prompt:
              'Lege den Ordner `archiv` an – aber nur, wenn es ihn noch nicht gibt. Nutze dafür einen Test mit `[[ -d … ]]` und `||` in einer Zeile.',
            hints: ['„Ist es ein Ordner? Sonst lege ihn an.“', '`[[ -d archiv ]] || mkdir archiv`'],
            checks: [
              { label: 'Ordner archiv existiert', type: 'exists', path: 'archiv', kind: 'dir' },
              { label: 'Test mit [[ -d verwendet', type: 'commandUsed', pattern: '\\[\\[\\s*-d\\s' },
            ],
            solution: ['[[ -d archiv ]] || mkdir archiv'],
            explanation:
              'Ist der Test wahr, wird `mkdir` übersprungen. Ist er falsch, läuft `mkdir`. So kannst du die Zeile beliebig oft ausführen, ohne eine Fehlermeldung zu bekommen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-test-6',
            kind: 'script',
            title: 'Was ist das?',
            fileName: 'was-ist.sh',
            prompt: `Schreibe \`was-ist.sh\`, das den Pfad aus \`$1\` untersucht und genau eine Zeile ausgibt:

- Ordner → \`<pfad>: Ordner\`
- Datei mit Inhalt → \`<pfad>: Datei\`
- leere Datei → \`<pfad>: leere Datei\`
- gibt es nicht → \`<pfad>: nicht vorhanden\` und Exit-Code \`1\``,
            setup: { files: { 'bericht.txt': 'Quartal 4\n', 'leer.txt': '' }, dirs: ['fotos'] },
            starter: `#!/bin/bash
pfad="$1"
if [[ -f $pfad ]]; then
  echo "$pfad: Datei"
fi
`,
            solution: `#!/bin/bash
pfad="$1"
if [[ -d $pfad ]]; then
  echo "$pfad: Ordner"
elif [[ -s $pfad ]]; then
  echo "$pfad: Datei"
elif [[ -f $pfad ]]; then
  echo "$pfad: leere Datei"
else
  echo "$pfad: nicht vorhanden"
  exit 1
fi
`,
            tests: [
              { name: 'Ordner', args: ['fotos'], expectStdout: 'fotos: Ordner', expectExit: 0 },
              { name: 'Datei mit Inhalt', args: ['bericht.txt'], expectStdout: 'bericht.txt: Datei', expectExit: 0 },
              { name: 'Leere Datei', args: ['leer.txt'], expectStdout: 'leer.txt: leere Datei', expectExit: 0 },
              { name: 'Fehlt', args: ['gibtsnicht.txt'], expectStdout: 'gibtsnicht.txt: nicht vorhanden', expectExit: 1 },
            ],
            hints: [
              'Prüfe zuerst `-d`, dann `-s`, dann `-f` – die Reihenfolge entscheidet.',
              '`-s` ist auch für Ordner wahr. Deshalb muss `-d` vor `-s` stehen.',
            ],
            explanation:
              'Bei if/elif gewinnt der erste wahre Test. `-s` ist für jede nicht leere Datei wahr, also muss die Prüfung auf „Datei mit Inhalt“ vor der allgemeinen `-f`-Prüfung kommen. Und weil auch Ordner eine Größe haben, steht `-d` ganz vorn.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u04-l5',
      title: 'Rechnen mit (( )) und Muster mit case',
      blocks: [
        {
          type: 'compare',
          items: [
            {
              label: 'Mit [[ ]]',
              code: 'if [[ $punkte -ge 50 && $punkte -lt 90 ]]; then',
              tone: 'neutral',
              md: 'Funktioniert, aber die Operatoren sind schwer zu lesen.',
            },
            {
              label: 'Mit (( ))',
              code: 'if (( punkte >= 50 && punkte < 90 )); then',
              tone: 'ok',
              md: 'Rechnet wie in Mathe: `<`, `>=`, `==`, `%`. Variablen brauchen kein `$`.',
            },
          ],
        },
        {
          type: 'text',
          md: '`(( ausdruck ))` rechnet ganzzahlig und liefert einen Exit-Code: Ergebnis ungleich 0 → Code 0 (wahr), Ergebnis 0 → Code 1 (falsch). Das ist anders herum als bei Exit-Codes – `(( ))` übersetzt „Rechenwahrheit“ in „Shellwahrheit“.',
        },
        {
          type: 'table',
          head: ['Ausdruck', 'Rechenergebnis', 'Exit-Code'],
          rows: [
            ['`(( 5 > 3 ))`', '1', '0 – wahr'],
            ['`(( 5 < 3 ))`', '0', '1 – falsch'],
            ['`(( 7 % 2 == 1 ))`', '1', '0 – wahr'],
            ['`(( 0 ))`', '0', '1 – falsch'],
            ['`(( x = 4 * 3 ))`', '12 (und x ist 12)', '0'],
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Stolperfalle i++',
          md: '`(( i++ ))` erhöht `i` um 1, liefert als Ergebnis aber den **alten** Wert von `i`. Ist `i` vorher 0, ist das Ergebnis 0 und der Exit-Code 1. Normalerweise egal – mit `set -e` bricht das Skript dort aber ab (Einheit 6). Sicher ist `(( i += 1 ))` oder `i=$(( i + 1 ))`.',
        },
        { type: 'heading', text: 'case: ein Wert, viele Muster' },
        {
          type: 'anatomy',
          title: 'Aufbau von case',
          lines: true,
          parts: [
            { label: 'Kopf', color: 'orange', code: 'case "$antwort" in', note: 'Der Wert, der geprüft wird.' },
            { label: 'Muster 1', color: 'green', code: '  j|J|ja|Ja)', note: '`|` trennt Alternativen.' },
            { label: 'Befehle', color: 'blue', code: '    echo "Weiter geht’s"\n    ;;', note: '`;;` beendet den Zweig.' },
            { label: 'Muster 2', color: 'green', code: '  n*|N*)\n    echo "Abbruch"\n    ;;', note: 'Glob-Muster wie bei Dateinamen: `*` (beliebig viele Zeichen), `?` (genau ein Zeichen), `[abc]` (eins davon), `[!0-9]` (ein Zeichen, aber keine Ziffer).' },
            { label: 'Rest', color: 'gray', code: '  *)\n    echo "Bitte j oder n"\n    ;;', note: '`*` passt auf alles – der Sonst-Fall, immer zuletzt.' },
            { label: 'Ende', color: 'purple', code: 'esac', note: '`case` rückwärts.' },
          ],
        },
        {
          type: 'trace',
          title: 'case sucht das erste passende Muster',
          code: `datei="urlaub.JPG"
case "$datei" in
  *.txt|*.md) echo "Text" ;;
  *.jpg|*.JPG|*.png) echo "Bild" ;;
  *) echo "Unbekannt" ;;
esac`,
          steps: [
            { line: 1, note: 'Wert festlegen.', vars: { datei: 'urlaub.JPG' } },
            { line: 2, note: 'case vergleicht „urlaub.JPG“ der Reihe nach mit den Mustern.', vars: { datei: 'urlaub.JPG' } },
            { line: 3, note: 'Weder `*.txt` noch `*.md` passen.', vars: { datei: 'urlaub.JPG' } },
            { line: 4, note: '`*.JPG` passt (Groß-/Kleinschreibung zählt!) → „Bild“.', vars: { datei: 'urlaub.JPG' }, out: 'Bild' },
            { line: 6, note: 'Nach `;;` geht es direkt hinter `esac` weiter. `*)` wird nicht mehr geprüft.', vars: { datei: 'urlaub.JPG' }, out: 'Bild' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-arith-1',
            kind: 'predict',
            title: 'Rechenwahrheit',
            prompt: 'Was gibt das Skript aus?',
            code: `a=7
b=12
(( a > b )); echo $?
(( a * 2 > b )); echo $?
(( a - 7 )); echo $?`,
            expected: '1\n0\n1',
            hints: ['Ergebnis ungleich 0 → Exit 0. Ergebnis 0 → Exit 1.'],
            explanation:
              '7 > 12 ist falsch → 1. 14 > 12 ist wahr → 0. `a - 7` ergibt 0, also „falsch“ → Exit-Code 1.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-case-1',
            kind: 'predict',
            title: 'Welches Muster gewinnt?',
            prompt: 'Was gibt das Skript aus?',
            code: `tier="Kater"
case "$tier" in
  Hund) echo "wuff" ;;
  K*) echo "miau" ;;
  Kater) echo "schnurr" ;;
  *) echo "???" ;;
esac`,
            options: ['miau', 'schnurr', 'miau\nschnurr', '???'],
            expected: 'miau',
            hints: ['case nimmt das **erste** passende Muster.'],
            explanation: '„Kater“ passt schon auf `K*`. Danach ist der case-Block beendet – das exaktere Muster `Kater` kommt nie dran.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-case-2',
            kind: 'fill',
            title: 'case vervollständigen',
            prompt: 'Ergänze die fehlenden Teile, damit das Skript für „start“ und „stop“ reagiert und sonst eine Hilfe zeigt.',
            code: `case "$1" {{in}}
  start) echo "Starte …" {{;;}}
  stop) echo "Stoppe …" ;;
  {{*}}) echo "Aufruf: $0 start|stop" ;;
{{esac}}`,
            hints: ['Kopfzeile: `case WERT in`. Zweige enden mit `;;`. Der Sonst-Fall passt auf alles.'],
            explanation: '`case … in` öffnet, `;;` schließt jeden Zweig, `*)` fängt alles Übrige und `esac` beendet den Block.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-arith-2',
            kind: 'script',
            title: 'Gerade oder ungerade?',
            fileName: 'gerade.sh',
            prompt: 'Schreibe `gerade.sh`: Für die Zahl in `$1` gibt es `<zahl> ist gerade` oder `<zahl> ist ungerade` aus. Nutze `(( ))` und den Rest-Operator `%`.',
            starter: `#!/bin/bash
zahl="$1"
echo "$zahl ist gerade"
`,
            solution: `#!/bin/bash
zahl="$1"
if (( zahl % 2 == 0 )); then
  echo "$zahl ist gerade"
else
  echo "$zahl ist ungerade"
fi
`,
            tests: [
              { name: '10', args: ['10'], expectStdout: '10 ist gerade', expectExit: 0 },
              { name: '7', args: ['7'], expectStdout: '7 ist ungerade', expectExit: 0 },
              { name: '0', args: ['0'], expectStdout: '0 ist gerade', expectExit: 0 },
            ],
            requires: [{ pattern: '\\(\\(', message: 'Verwende (( )).' }],
            hints: ['`zahl % 2` ist der Rest beim Teilen durch 2.', '`if (( zahl % 2 == 0 )); then … else … fi`'],
            explanation: 'Eine Zahl ist gerade, wenn beim Teilen durch 2 kein Rest bleibt. In `(( ))` brauchst du kein `$` vor `zahl`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-case-3',
            kind: 'script',
            title: 'Dateitypen erkennen',
            fileName: 'typ.sh',
            prompt: `Schreibe \`typ.sh\`, das am Dateinamen in \`$1\` den Typ erkennt und ausgibt:

- \`.jpg\` oder \`.png\` → \`Bild\`
- \`.txt\` oder \`.md\` → \`Text\`
- \`.sh\` → \`Skript\`
- alles andere → \`Unbekannt\`

Nutze \`case\`.`,
            starter: `#!/bin/bash
case "$1" in
  *) echo "Unbekannt" ;;
esac
`,
            solution: `#!/bin/bash
case "$1" in
  *.jpg|*.png) echo "Bild" ;;
  *.txt|*.md) echo "Text" ;;
  *.sh) echo "Skript" ;;
  *) echo "Unbekannt" ;;
esac
`,
            tests: [
              { name: 'urlaub.png', args: ['urlaub.png'], expectStdout: 'Bild' },
              { name: 'katze.jpg', args: ['katze.jpg'], expectStdout: 'Bild' },
              { name: 'README.md', args: ['README.md'], expectStdout: 'Text' },
              { name: 'backup.sh', args: ['backup.sh'], expectStdout: 'Skript' },
              { name: 'archiv.zip', args: ['archiv.zip'], expectStdout: 'Unbekannt' },
            ],
            requires: [{ pattern: '\\bcase\\b', message: 'Verwende case.' }],
            hints: ['Muster mit Alternativen: `*.jpg|*.png)`', 'Der Fall `*)` muss als letzter stehen.'],
            explanation: 'case vergleicht mit Glob-Mustern. `*.jpg|*.png` passt auf beide Endungen, `*)` fängt den Rest ab.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-case-neg-1',
            kind: 'script',
            title: 'Nur Ziffern?',
            fileName: 'ziffern.sh',
            prompt: `\`ziffern.sh\` soll prüfen, ob \`$1\` nur aus Ziffern besteht, und \`Zahl\` oder \`keine Zahl\` ausgeben. Das Skript hat einen Denkfehler: Es sagt schon \`Zahl\`, sobald **irgendeine** Ziffer vorkommt – auch bei \`4x2\`.

Dreh die Frage um: Statt „Kommt eine Ziffer vor?“ frag „Kommt irgendwo ein Zeichen vor, das **keine** Ziffer ist?“. Auch ein leeres Argument ist keine Zahl – das leere Muster schreibst du als \`''\`.`,
            starter: `#!/bin/bash
case "$1" in
  *[0-9]*) echo "Zahl" ;;
  *) echo "keine Zahl" ;;
esac
`,
            solution: `#!/bin/bash
case "$1" in
  ''|*[!0-9]*) echo "keine Zahl" ;;
  *) echo "Zahl" ;;
esac
`,
            tests: [
              { name: '42', args: ['42'], expectStdout: 'Zahl' },
              { name: '4x2', args: ['4x2'], expectStdout: 'keine Zahl' },
              { name: '-5', args: ['-5'], expectStdout: 'keine Zahl' },
              { name: 'abc', args: ['abc'], expectStdout: 'keine Zahl' },
              { name: 'leer', args: [''], expectStdout: 'keine Zahl' },
            ],
            requires: [
              { pattern: '\\bcase\\b', message: 'Verwende case.' },
              { pattern: '\\[!0-9\\]', message: 'Verwende das Muster [!0-9] für „keine Ziffer“.' },
            ],
            hints: [
              '`[!0-9]` steht für genau ein Zeichen, das keine Ziffer ist. Davor und dahinter darf beliebig viel stehen.',
              'Das Muster für „enthält irgendwo eine Nicht-Ziffer“ ist `*[!0-9]*`. Der Sonst-Fall `*)` ist dann die Zahl.',
              '`\'\'|*[!0-9]*) echo "keine Zahl" ;;` als erster Zweig, danach `*) echo "Zahl" ;;`',
            ],
            explanation:
              '`*[0-9]*` passt schon, wenn eine einzige Ziffer vorkommt – damit lässt sich „nur Ziffern“ nicht prüfen. Umgekehrt geht es: Passt `*[!0-9]*`, steckt irgendwo ein falsches Zeichen drin. Bleibt nur der leere Text übrig, der keine Nicht-Ziffer enthält, aber trotzdem keine Zahl ist – den fängt `\'\'` ab.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u04-l6',
      title: 'Praxis',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '📥', title: 'Eingabe prüfen', text: 'Fehlt etwas? Ist es gültig?' },
            { icon: '🚦', title: 'Entscheiden', text: 'if, case oder (( ))' },
            { icon: '📤', title: 'Antworten', text: 'Ausgabe und passender Exit-Code' },
          ],
        },
        {
          type: 'text',
          md: 'Die folgenden Aufgaben verbinden alles aus dieser Einheit. Prüfe zuerst die Eingaben, dann triff die Entscheidung und beende das Skript mit einem sinnvollen Exit-Code.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-praxis-1',
            kind: 'script',
            title: 'Notenrechner',
            fileName: 'note.sh',
            prompt: `Schreibe \`note.sh\`, das Punkte (0–100) aus \`$1\` in eine Bewertung übersetzt:

- ab 90 → \`sehr gut\`
- ab 75 → \`gut\`
- ab 50 → \`bestanden\`
- darunter → \`nicht bestanden\`

Fehlt das Argument, gib \`Aufruf: note.sh PUNKTE\` aus und beende mit Exit-Code \`2\`. Ist das Argument keine Zahl (enthält es etwas anderes als Ziffern), gib \`Keine Zahl: <eingabe>\` aus, ebenfalls mit Exit-Code \`2\`.`,
            starter: `#!/bin/bash
punkte="$1"
if (( punkte >= 90 )); then
  echo "sehr gut"
fi
`,
            solution: `#!/bin/bash
punkte="$1"

if [[ -z $punkte ]]; then
  echo "Aufruf: note.sh PUNKTE"
  exit 2
fi

case "$punkte" in
  *[!0-9]*)
    echo "Keine Zahl: $punkte"
    exit 2
    ;;
esac

if (( punkte >= 90 )); then
  echo "sehr gut"
elif (( punkte >= 75 )); then
  echo "gut"
elif (( punkte >= 50 )); then
  echo "bestanden"
else
  echo "nicht bestanden"
fi
`,
            tests: [
              { name: '95 Punkte', args: ['95'], expectStdout: 'sehr gut', expectExit: 0 },
              { name: 'genau 75', args: ['75'], expectStdout: 'gut', expectExit: 0 },
              { name: '50 Punkte', args: ['50'], expectStdout: 'bestanden', expectExit: 0 },
              { name: '12 Punkte', args: ['12'], expectStdout: 'nicht bestanden', expectExit: 0 },
              { name: 'ohne Argument', args: [], expectStdout: 'Aufruf: note.sh PUNKTE', expectExit: 2 },
              { name: 'keine Zahl', args: ['viel'], expectStdout: 'Keine Zahl: viel', expectExit: 2 },
            ],
            hints: [
              'Reihenfolge: erst leer? (`-z`), dann keine Zahl?, dann die Notenstufen von oben nach unten.',
              'Ein Wert, der irgendwo eine Nicht-Ziffer enthält, passt auf das case-Muster `*[!0-9]*`.',
              'Die Stufen: `if (( punkte >= 90 )) … elif (( punkte >= 75 )) … elif (( punkte >= 50 )) … else … fi`',
            ],
            explanation:
              'Die Eingabeprüfung kommt zuerst, damit `(( ))` nie mit Unsinn rechnet. Die Stufen prüfst du von oben nach unten: Wer 95 hat, erfüllt auch `>= 50` – aber der erste wahre Zweig gewinnt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-praxis-2',
            kind: 'script',
            title: 'Löschen mit Rückfrage',
            fileName: 'loeschen.sh',
            prompt: `Schreibe \`loeschen.sh\`, das die Datei aus \`$1\` erst nach einer Rückfrage löscht:

1. Gibt es die Datei nicht, gib \`<datei> gibt es nicht.\` aus und beende mit Exit-Code \`1\`.
2. Sonst gib \`<datei> wirklich löschen? (j/n)\` aus und lies die Antwort mit \`read -r antwort\` (liest eine Zeile von der Eingabe in die Variable \`antwort\`).
3. Bei \`j\`, \`J\`, \`ja\` oder \`Ja\`: Datei löschen und \`Gelöscht.\` ausgeben.
4. Bei \`n\`, \`N\`, \`nein\` oder \`Nein\`: \`Abgebrochen.\` ausgeben.
5. Bei allem anderen: \`Ungültige Antwort.\` ausgeben, Exit-Code \`2\`.`,
            setup: { files: { 'alt.txt': 'veraltet\n' } },
            starter: `#!/bin/bash
datei="$1"
echo "$datei wirklich löschen? (j/n)"
read -r antwort
`,
            solution: `#!/bin/bash
datei="$1"

if [[ ! -f $datei ]]; then
  echo "$datei gibt es nicht."
  exit 1
fi

echo "$datei wirklich löschen? (j/n)"
read -r antwort

case "$antwort" in
  j|J|ja|Ja)
    rm "$datei"
    echo "Gelöscht."
    ;;
  n|N|nein|Nein)
    echo "Abgebrochen."
    ;;
  *)
    echo "Ungültige Antwort."
    exit 2
    ;;
esac
`,
            tests: [
              {
                name: 'Antwort ja',
                args: ['alt.txt'],
                stdin: 'ja\n',
                expectStdout: 'alt.txt wirklich löschen? (j/n)\nGelöscht.',
                expectExit: 0,
                expectFiles: [{ path: 'alt.txt', exists: false }],
              },
              {
                name: 'Antwort n',
                args: ['alt.txt'],
                stdin: 'n\n',
                expectStdout: 'alt.txt wirklich löschen? (j/n)\nAbgebrochen.',
                expectExit: 0,
                expectFiles: [{ path: 'alt.txt', exists: true }],
              },
              {
                name: 'Unsinn',
                args: ['alt.txt'],
                stdin: 'vielleicht\n',
                expectStdout: 'alt.txt wirklich löschen? (j/n)\nUngültige Antwort.',
                expectExit: 2,
                expectFiles: [{ path: 'alt.txt', exists: true }],
              },
              { name: 'Datei fehlt', args: ['neu.txt'], expectStdout: 'neu.txt gibt es nicht.', expectExit: 1 },
            ],
            requires: [{ pattern: '\\bcase\\b', message: 'Werte die Antwort mit case aus.' }],
            hints: [
              'Erst `if [[ ! -f $datei ]]; then … exit 1; fi`, dann fragen.',
              'Die Antwort-Varianten passen in case-Muster wie `j|J|ja|Ja)`.',
            ],
            explanation:
              'Die Prüfung auf Existenz steht vor der Frage – sonst fragt das Skript nach einer Datei, die es gar nicht gibt. `case` fasst die vielen Schreibweisen übersichtlich zusammen, und `*)` fängt alle unerwarteten Antworten ab.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-praxis-3',
            kind: 'terminal',
            title: 'Fehler-Log sichern',
            prompt:
              'Kopiere `logs/app.log` nach `fehler.log` – aber nur, wenn `logs/app.log` eine Datei ist **und** das Wort `ERROR` enthält. Schreibe alles in eine Zeile mit `&&`.',
            setup: {
              files: { 'logs/app.log': 'INFO Start\nERROR Datenbank nicht erreichbar\nINFO Ende\n' },
            },
            hints: [
              'Drei Befehle: Test auf Datei, grep -q, cp.',
              '`[[ -f logs/app.log ]] && grep -q ERROR logs/app.log && cp logs/app.log fehler.log`',
            ],
            checks: [
              { label: 'fehler.log existiert', type: 'exists', path: 'fehler.log', kind: 'file' },
              { label: 'fehler.log enthält die Fehlermeldung', type: 'fileContains', path: 'fehler.log', text: 'ERROR Datenbank' },
              { label: 'Test mit [[ -f', type: 'commandUsed', pattern: '\\[\\[\\s*-f' },
              { label: 'grep -q verwendet', type: 'commandUsed', pattern: 'grep\\s+-q' },
            ],
            solution: ['[[ -f logs/app.log ]] && grep -q ERROR logs/app.log && cp logs/app.log fehler.log'],
            explanation:
              'Jedes `&&` ist ein Tor: `cp` läuft nur, wenn beide Prüfungen davor erfolgreich waren. Fehlt die Datei oder steht kein ERROR darin, passiert nichts.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u04-praxis-4',
            kind: 'predict',
            title: 'Alles zusammen',
            prompt: 'Das Skript wird mit `bash skript.sh 15` aufgerufen. Was gibt es aus?',
            args: ['15'],
            code: `n=$1
if (( n % 15 == 0 )); then
  echo "FizzBuzz"
elif (( n % 3 == 0 )); then
  echo "Fizz"
fi
[[ $n -gt 10 ]] && echo "zweistellig"
case $n in
  1*) echo "beginnt mit 1" ;;
  *5) echo "endet mit 5" ;;
esac`,
            expected: 'FizzBuzz\nzweistellig\nbeginnt mit 1',
            hints: ['Bei if/elif und case gewinnt jeweils nur der erste Treffer.'],
            explanation:
              '15 ist durch 15 teilbar → „FizzBuzz“, der elif-Zweig wird übersprungen. 15 > 10 → „zweistellig“. Im case passt schon `1*`, darum erscheint „endet mit 5“ nicht.',
          },
        },
      ],
    },
  ],
};
