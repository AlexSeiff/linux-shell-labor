import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u02',
  number: 2,
  title: 'Dein erstes Skript',
  subtitle: 'Shebang, Ausführungsrechte, PATH – vom Befehl zum eigenen Werkzeug',
  icon: '📜',
  color: 'purple',
  minutes: 55,
  lessons: [
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u02-l1',
      title: 'Was ist ein Skript?',
      blocks: [
        {
          type: 'compare',
          items: [
            {
              label: 'Jedes Mal tippen',
              code: 'mkdir -p sicherung\ncp -r notizen sicherung/\necho "Fertig"',
              tone: 'warn',
              md: 'Drei Befehle, jeden Tag aufs Neue. Ein Tippfehler – und die Sicherung fehlt.',
            },
            {
              label: 'Einmal aufschreiben',
              code: './sichern.sh',
              tone: 'ok',
              md: 'Dieselben Befehle stehen in einer Datei. Ein Aufruf erledigt alles, jedes Mal gleich.',
            },
          ],
        },
        {
          type: 'text',
          md: 'Ein **Shell-Skript** ist eine Textdatei mit Befehlen, die die Shell der Reihe nach ausführt – so, als würdest du sie nacheinander eintippen. Die Endung `.sh` ist nur eine Konvention, die Menschen hilft.',
        },
        {
          type: 'cards',
          columns: 3,
          items: [
            { icon: '🔁', title: 'Wiederholbar', md: 'Läuft jedes Mal exakt gleich ab.' },
            { icon: '📝', title: 'Dokumentiert', md: 'Die Datei zeigt, *was* passiert – auch in einem Jahr noch.' },
            { icon: '🤝', title: 'Teilbar', md: 'Kolleginnen und Kollegen bekommen dein Werkzeug als Datei.' },
          ],
        },
        { type: 'heading', text: 'Dateien ohne Editor schreiben' },
        {
          type: 'text',
          md: 'Im Labor gibt es keinen Editor. `echo "Text"` gibt Text aus. Mit einer **Umleitung** landet diese Ausgabe in einer Datei: `>` leitet die Ausgabe eines Befehls in eine Datei um, statt sie anzuzeigen.',
        },
        {
          type: 'compare',
          items: [
            { label: '> überschreibt', code: 'echo "eins" > liste.txt', tone: 'warn', md: 'Legt die Datei neu an. Alter Inhalt ist **weg**.' },
            { label: '>> hängt an', code: 'echo "zwei" >> liste.txt', tone: 'ok', md: 'Schreibt ans Ende. Alter Inhalt bleibt.' },
          ],
        },
        {
          type: 'anatomy',
          title: 'Here-Doc: mehrere Zeilen auf einmal',
          parts: [
            { label: 'Befehl', color: 'teal', code: 'cat', note: '`cat` gibt aus, was es bekommt.' },
            { label: 'Ziel', color: 'orange', code: ' > hallo.sh', note: 'Die Ausgabe landet in `hallo.sh`.' },
            { label: 'Here-Doc-Start', color: 'purple', code: " <<'EOF'\n", note: 'Alles bis zur Endmarke ist Eingabe. Die Anführungszeichen um `EOF` verhindern, dass `$` darin ersetzt wird.' },
            { label: 'Inhalt', color: 'blue', code: '#!/bin/bash\necho "Hallo"\n', note: 'Diese Zeilen kommen 1:1 in die Datei. Was `#!/bin/bash` bedeutet, erfährst du in der nächsten Lektion.' },
            { label: 'Endmarke', color: 'purple', code: 'EOF', note: 'Muss allein am Zeilenanfang stehen.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Skript anlegen und starten',
          steps: [
            { cmd: "cat > hallo.sh <<'EOF'\n#!/bin/bash\necho \"Hallo\"\nEOF" },
            { cmd: 'cat hallo.sh', out: '#!/bin/bash\necho "Hallo"' },
            { cmd: 'bash hallo.sh', out: 'Hallo' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-skript-1',
            kind: 'quiz',
            title: 'Was ist ein Shell-Skript?',
            prompt: 'Welche Beschreibung trifft am besten zu?',
            options: [
              'Eine Textdatei mit Shell-Befehlen, die der Reihe nach ausgeführt werden',
              'Ein kompiliertes Programm, das nur auf Linux läuft',
              'Eine Datei, die zwingend auf `.sh` enden muss, sonst startet sie nicht',
              'Eine Liste von Befehlen, die die Shell beim Systemstart automatisch lädt',
            ],
            answer: 0,
            hints: ['Öffne ein Skript mit `cat` – was siehst du?'],
            explanation: 'Ein Skript ist reiner Text. Die Endung `.sh` ist nur ein Hinweis für Menschen; entscheidend sind Shebang und Ausführungsrecht.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-skript-2',
            kind: 'predict',
            title: 'Anhängen',
            prompt: 'Was gibt der letzte Befehl aus?',
            code: 'echo "eins" > liste.txt\necho "zwei" >> liste.txt\necho "drei" >> liste.txt\ncat liste.txt',
            expected: 'eins\nzwei\ndrei',
            hints: ['`>>` hängt an, `>` überschreibt.'],
            explanation: 'Das erste `>` legt die Datei an, die beiden `>>` hängen jeweils eine Zeile an.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-skript-3',
            kind: 'predict',
            title: 'Überschrieben',
            prompt: 'Was steht am Ende in `notiz.txt`?',
            code: 'echo "Einkaufen" > notiz.txt\necho "Sport" >> notiz.txt\necho "Lesen" > notiz.txt\ncat notiz.txt',
            expected: 'Lesen',
            options: ['Lesen', 'Einkaufen\nSport\nLesen', 'Einkaufen\nLesen', 'Sport\nLesen'],
            hints: ['Schau dir die letzte Umleitung genau an.'],
            explanation: 'Das dritte `echo` benutzt `>` und überschreibt die Datei komplett. Ein typischer Fehler, der schon viele Notizen gekostet hat.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-skript-4',
            kind: 'terminal',
            title: 'Zeile für Zeile',
            prompt: 'Lege mit `echo` und Umleitungen die Datei `moin.sh` mit genau diesen zwei Zeilen an:\n\n1. `#!/bin/bash`\n2. `echo "Moin"`\n\nStarte sie danach mit `bash moin.sh`.\n\nTipp: Setze den Text hinter `echo` jeweils in einfache Anführungszeichen `\'…\'`. Dann landet er Zeichen für Zeichen in der Datei.',
            checks: [
              { label: 'Zeile 1: Shebang', type: 'fileContains', path: 'moin.sh', text: '#!/bin/bash' },
              { label: 'Zeile 2: echo-Befehl', type: 'fileContains', path: 'moin.sh', text: 'echo "Moin"' },
              { label: 'Skript ausgeführt', type: 'outputContains', text: 'Moin' },
            ],
            solution: ["echo '#!/bin/bash' > moin.sh", "echo 'echo \"Moin\"' >> moin.sh", 'bash moin.sh'],
            hints: [
              'Die erste Zeile legt die Datei mit `>` an, die zweite hängt mit `>>` an.',
              "`echo '#!/bin/bash' > moin.sh` und `echo 'echo \"Moin\"' >> moin.sh`",
            ],
            explanation: 'Die erste Zeile legt die Datei mit `>` an, die zweite hängt mit `>>` an. In einfachen Anführungszeichen interpretiert die Shell nichts – auch nicht das `!` oder die doppelten Anführungszeichen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-skript-5',
            kind: 'terminal',
            title: 'Here-Doc',
            prompt: 'Lege mit einem Here-Doc die Datei `einkauf.sh` an. Sie soll drei Zeilen enthalten:\n\n1. `#!/bin/bash`\n2. `echo "Milch"`\n3. `echo "Brot"`\n\nFühre sie danach mit `bash einkauf.sh` aus.',
            checks: [
              { label: 'Shebang vorhanden', type: 'fileContains', path: 'einkauf.sh', text: '#!/bin/bash' },
              { label: 'Beide echo-Zeilen vorhanden', type: 'fileContains', path: 'einkauf.sh', text: 'echo "Milch"\necho "Brot"' },
              { label: 'Ausgabe „Brot“', type: 'outputContains', text: 'Brot' },
            ],
            solution: ["cat > einkauf.sh <<'EOF'\n#!/bin/bash\necho \"Milch\"\necho \"Brot\"\nEOF", 'bash einkauf.sh'],
            hints: [
              "Beginne mit `cat > einkauf.sh <<'EOF'` und drücke Enter.",
              'Tippe die drei Zeilen und schließe mit einer Zeile, die nur `EOF` enthält.',
            ],
            explanation: "Ein Here-Doc ist bequem für mehrzeilige Dateien. `<<'EOF'` mit Anführungszeichen sorgt dafür, dass Zeichen wie `$` unverändert in der Datei landen.",
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u02-l2',
      title: 'Shebang und Kommentare',
      blocks: [
        {
          type: 'anatomy',
          title: 'Aufbau eines guten Skripts',
          parts: [
            { label: 'Shebang', color: 'purple', code: '#!/bin/bash\n', note: 'Erste Zeile, erste Zeichen: Mit welchem Programm soll die Datei laufen?' },
            {
              label: 'Kopfkommentar',
              color: 'gray',
              code: '# sichern.sh – kopiert den Ordner notizen nach sicherung/\n# Aufruf: ./sichern.sh\n',
              note: 'Was macht das Skript, wie ruft man es auf? Für Menschen, die Shell ignoriert es.',
            },
            { label: 'Befehle', color: 'teal', code: 'mkdir -p sicherung\ncp -r notizen sicherung/', note: 'Die eigentliche Arbeit, Zeile für Zeile.' },
            { label: 'Zeilenkommentar', color: 'gray', code: '   # Inhalt kopieren\n', note: 'Ab `#` bis zum Zeilenende ist alles Kommentar.' },
            { label: 'Rückmeldung', color: 'green', code: 'echo "Sicherung fertig"', note: 'Sagt, dass alles geklappt hat.' },
          ],
        },
        {
          type: 'text',
          md: 'Die **Shebang**-Zeile (von *sharp* `#` und *bang* `!`) sagt dem Betriebssystem, welcher **Interpreter** – also welches Programm – die Datei ausführen soll. Für die Shell selbst ist sie nur ein Kommentar.',
        },
        {
          type: 'compare',
          items: [
            { label: 'Fester Pfad', code: '#!/bin/bash', tone: 'ok', md: 'Der Klassiker. Funktioniert überall, wo Bash unter `/bin/bash` liegt.' },
            { label: 'Über env', code: '#!/usr/bin/env bash', tone: 'ok', md: 'Sucht `bash` in den Ordnern des PATH (mehr dazu in der Lektion „Der PATH“). Praktisch, wenn Bash woanders installiert ist (z. B. macOS mit Homebrew).' },
            { label: 'Falsch herum', code: '!#/bin/bash', tone: 'err', md: 'Kein Shebang, sondern ein Befehl `!#/bin/bash` – führt zu einem Fehler.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Wirklich ganz oben',
          md: 'Der Shebang muss in **Zeile 1** stehen und mit `#!` beginnen. Eine Leerzeile oder ein Kommentar davor – und er ist wirkungslos.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-shebang-1',
            kind: 'bug',
            title: 'Was stimmt hier nicht?',
            prompt: 'Dieses Skript startet mit `./begruessung.sh` nicht richtig. Klicke die fehlerhafte Zeile an.',
            code: '!#/bin/bash\n# begruessung.sh – sagt Hallo\necho "Hallo und willkommen"',
            bugLines: [1],
            hints: ['Lies die ersten zwei Zeichen ganz genau.'],
            explanation: 'Der Shebang beginnt mit `#!`, nicht mit `!#`. Sonst erkennt der Kernel ihn nicht.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-shebang-2',
            kind: 'predict',
            title: 'Wo beginnt ein Kommentar?',
            prompt: 'Was gibt dieses Skript aus?',
            code: '# echo "A"\necho "B" # echo "C"\necho "D # E"\necho F#G',
            expected: 'B\nD # E\nF#G',
            options: ['B\nD # E\nF#G', 'B\nD\nF', 'A\nB\nD # E\nF#G', 'B\nD # E\nF'],
            hints: [
              'In Anführungszeichen ist `#` ein ganz normales Zeichen.',
              'Ein Kommentar beginnt nur, wenn `#` am Anfang eines Wortes steht.',
            ],
            explanation: 'Zeile 1 ist komplett Kommentar. In Zeile 2 beginnt der Kommentar beim freistehenden `#`. In `"D # E"` steht `#` in Anführungszeichen, in `F#G` mitten im Wort – beides wird ausgegeben.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-shebang-3',
            kind: 'script',
            title: 'Steckbrief mit Kopf',
            prompt: 'Schreibe `steckbrief.sh`:\n\n- Zeile 1: Shebang für Bash\n- danach ein Kopfkommentar, der sagt, was das Skript tut\n- dann gibt es genau diese zwei Zeilen aus: `Name: Shell-Labor` und `Sprache: Bash`',
            fileName: 'steckbrief.sh',
            starter: '# TODO: Shebang in Zeile 1\n# TODO: Kopfkommentar\n# TODO: zwei Zeilen ausgeben\n',
            solution: '#!/bin/bash\n# steckbrief.sh – zeigt einen kurzen Steckbrief an\n# Aufruf: ./steckbrief.sh\necho "Name: Shell-Labor"\necho "Sprache: Bash"\n',
            tests: [{ name: 'Gibt den Steckbrief aus', expectStdout: 'Name: Shell-Labor\nSprache: Bash', expectExit: 0 }],
            requires: [
              { pattern: '^#!\\s*/(usr/)?bin/(env\\s+)?bash', message: 'Zeile 1 muss der Shebang sein, z. B. `#!/bin/bash`.' },
              { pattern: '\\n#[^!]', message: 'Füge einen Kopfkommentar hinzu, der mit `#` beginnt.' },
            ],
            hints: ['Shebang: `#!/bin/bash`', 'Kommentarzeilen beginnen mit `#` und einem Leerzeichen.', 'Zwei `echo`-Befehle erzeugen die Ausgabe.'],
            explanation: 'Shebang, Kopfkommentar, Befehle – diese Reihenfolge hat jedes ordentliche Skript. Der Kommentar kostet zehn Sekunden und spart später viel Rätselraten.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-shebang-4',
            kind: 'quiz',
            title: 'Wofür env?',
            prompt: 'Was ist der Vorteil von `#!/usr/bin/env bash` gegenüber `#!/bin/bash`?',
            options: [
              'Bash wird über den PATH gesucht, egal in welchem Ordner sie installiert ist.',
              'Das Skript läuft dadurch schneller.',
              'Das Skript braucht kein Ausführungsrecht mehr.',
              'Alle Umgebungsvariablen werden vorher gelöscht.',
            ],
            answer: 0,
            hints: ['`env` startet ein Programm, das es über den PATH findet.'],
            explanation: '`env bash` sucht `bash` in den Ordnern des PATH. Das macht Skripte portabler, etwa wenn Bash unter `/usr/local/bin` liegt.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u02-l3',
      title: 'Ausführungsrechte',
      blocks: [
        { type: 'diagram', name: 'permissions', caption: 'Drei Gruppen à drei Rechte' },
        {
          type: 'anatomy',
          title: 'Eine Zeile aus `ls -l`',
          parts: [
            { label: 'Typ', color: 'gray', code: '-', note: '`-` = Datei, `d` = Verzeichnis, `l` = Verknüpfung.' },
            { label: 'Besitzer', color: 'green', code: 'rwx', note: 'Die Besitzerin darf lesen, schreiben, ausführen.' },
            { label: 'Gruppe', color: 'blue', code: 'r-x', note: 'Mitglieder der Gruppe dürfen lesen und ausführen.' },
            { label: 'Andere', color: 'orange', code: 'r--', note: 'Alle anderen dürfen nur lesen.' },
            { label: 'Links', color: 'gray', code: ' 1', note: 'Anzahl der Verweise – für uns unwichtig.' },
            { label: 'Besitzer und Gruppe', color: 'purple', code: ' lernende lernende', note: 'Wem die Datei gehört.' },
            { label: 'Größe, Datum, Name', color: 'teal', code: ' 42 Dec 15 10:00 hallo.sh', note: 'Größe in Byte, letzte Änderung, Dateiname.' },
          ],
        },
        {
          type: 'table',
          head: ['Recht', 'Buchstabe', 'Wert', 'bei Dateien', 'bei Ordnern'],
          rows: [
            ['lesen', '`r`', '4', 'Inhalt ansehen', 'Inhalt auflisten'],
            ['schreiben', '`w`', '2', 'ändern', 'Dateien anlegen/löschen'],
            ['ausführen', '`x`', '1', 'als Programm starten', 'hineinwechseln (`cd`)'],
          ],
        },
        {
          type: 'text',
          md: 'Pro Gruppe zählst du die Werte zusammen: `rwx` = 4+2+1 = **7**, `r-x` = 4+1 = **5**, `r--` = **4**. So wird `rwxr-xr--` zu `754`. Es geht auch mit Buchstaben: `chmod +x datei` fügt das Ausführungsrecht hinzu, `chmod -x datei` nimmt es wieder weg.',
        },
        {
          type: 'compare',
          items: [
            { label: '755', code: 'chmod 755 skript.sh', tone: 'ok', md: '`rwxr-xr-x` – du darfst alles, andere dürfen lesen und ausführen. Typisch für Skripte.' },
            { label: '644', code: 'chmod 644 notiz.txt', tone: 'info', md: '`rw-r--r--` – du schreibst, alle lesen. Typisch für normale Dateien.' },
            { label: '700', code: 'chmod 700 privat.sh', tone: 'warn', md: '`rwx------` – nur du darfst irgendetwas.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Permission denied – und die Lösung',
          setup: { files: { 'hallo.sh': '#!/bin/bash\necho "Hallo"\n' } },
          steps: [
            { cmd: './hallo.sh', out: 'bash: ./hallo.sh: Permission denied' },
            { cmd: 'chmod +x hallo.sh' },
            { cmd: 'ls -l hallo.sh', out: '-rwxr-xr-x 1 lernende lernende 25 Dec 15 10:00 hallo.sh' },
            { cmd: './hallo.sh', out: 'Hallo' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-rechte-1',
            kind: 'quiz',
            title: 'Permission denied',
            prompt: '`./backup.sh` meldet `Permission denied`. Was ist die wahrscheinlichste Ursache?',
            options: [
              'Der Datei fehlt das Ausführungsrecht `x`.',
              'Die Datei hat keine Endung `.sh`.',
              'Der Shebang fehlt.',
              'Du stehst im falschen Verzeichnis.',
            ],
            answer: 0,
            hints: ['Bei falschem Verzeichnis käme „No such file or directory“.'],
            explanation: 'Ohne `x`-Recht weigert sich das System, die Datei als Programm zu starten. `chmod +x backup.sh` behebt das.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-rechte-2',
            kind: 'match',
            title: 'Buchstaben und Zahlen',
            prompt: 'Ordne jeder Rechte-Zeichenkette ihren Oktalwert zu.',
            pairs: [
              { left: '`rwxr-xr-x`', right: '755' },
              { left: '`rw-r--r--`', right: '644' },
              { left: '`rwx------`', right: '700' },
              { left: '`rw-------`', right: '600' },
            ],
            hints: ['r = 4, w = 2, x = 1. Rechne jede Dreiergruppe einzeln.'],
            explanation: 'Jede Ziffer steht für eine Dreiergruppe: Besitzer, Gruppe, andere. `rw-` = 4+2 = 6, `r-x` = 4+1 = 5.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-rechte-3',
            kind: 'quiz',
            title: '754 entschlüsseln',
            prompt: 'Eine Datei hat die Rechte `754`. Was dürfen „andere“ Benutzer?',
            options: ['Nur lesen', 'Lesen und ausführen', 'Lesen, schreiben und ausführen', 'Gar nichts'],
            answer: 0,
            hints: ['Die letzte Ziffer gilt für die anderen.'],
            explanation: '4 = nur `r`. Die Besitzerin hat 7 (`rwx`), die Gruppe 5 (`r-x`), alle anderen 4 (`r--`).',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-rechte-4',
            kind: 'fill',
            title: 'Rechte in Zahlen',
            prompt: 'Setze die Rechte so: Das Skript bekommt `rwxr-xr-x`, die Notiz `rw-r--r--`.',
            code: 'touch skript.sh notiz.txt\nchmod {{755}} skript.sh\nchmod {{644}} notiz.txt',
            hints: ['`rwx` = 7, `r-x` = 5, `rw-` = 6, `r--` = 4.'],
            explanation: '755 ist der Standard für Skripte und Programme, 644 für normale Dateien.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-rechte-5',
            kind: 'terminal',
            title: 'Startklar machen',
            prompt: 'Das Skript `backup.sh` liegt schon bereit. Mach es ausführbar und starte es mit `./backup.sh`.',
            setup: { files: { 'backup.sh': '#!/bin/bash\n# backup.sh – Demo\necho "Backup fertig"\n' } },
            checks: [
              { label: '`backup.sh` ist ausführbar', type: 'executable', path: 'backup.sh' },
              { label: 'Mit `./` gestartet', type: 'commandUsed', pattern: '^\\s*\\./backup\\.sh' },
              { label: 'Ausgabe „Backup fertig“', type: 'outputContains', text: 'Backup fertig' },
            ],
            solution: ['chmod +x backup.sh', './backup.sh'],
            hints: ['`chmod +x` fügt das Ausführungsrecht hinzu.', '`chmod +x backup.sh`, dann `./backup.sh`'],
            explanation: '`chmod +x` ohne Angabe einer Gruppe setzt das `x`-Recht in der Regel für Besitzer, Gruppe und andere. Danach startet `./backup.sh` direkt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-rechte-6',
            kind: 'terminal',
            title: 'Zwei auf einen Streich',
            prompt: 'Mache die beiden Skripte `start.sh` und `stopp.sh` mit **einem** `chmod`-Befehl ausführbar, und zwar mit dem Oktalwert für `rwxr-xr-x`. `liesmich.txt` bleibt, wie es ist.',
            setup: {
              files: {
                'start.sh': '#!/bin/bash\necho "Start"\n',
                'stopp.sh': '#!/bin/bash\necho "Stopp"\n',
                'liesmich.txt': 'Bitte zuerst start.sh ausführen.\n',
              },
            },
            checks: [
              { label: '`start.sh` ist ausführbar', type: 'executable', path: 'start.sh' },
              { label: '`stopp.sh` ist ausführbar', type: 'executable', path: 'stopp.sh' },
              { label: 'Oktalwert 755 benutzt', type: 'commandUsed', pattern: '^\\s*chmod\\s+755\\s' },
            ],
            solution: ['chmod 755 start.sh stopp.sh'],
            hints: ['`chmod` nimmt mehrere Dateien als Argumente.', '`chmod 755 start.sh stopp.sh` – oder kurz `chmod 755 *.sh`.'],
            explanation: 'Wie fast alle Befehle nimmt `chmod` beliebig viele Dateien. Mit dem Muster `*.sh` triffst du alle Skripte im Ordner.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u02-l4',
      title: 'Drei Wege, ein Skript zu starten',
      blocks: [
        { type: 'diagram', name: 'subshell-vs-source', caption: 'Kind-Prozess oder dieselbe Shell?' },
        {
          type: 'table',
          head: ['Aufruf', 'braucht `x`-Recht', 'nutzt Shebang', 'neuer Prozess', 'Änderungen bleiben in deiner Shell'],
          rows: [
            ['`./skript.sh`', 'ja', 'ja', 'ja', 'nein'],
            ['`bash skript.sh`', 'nein', 'nein (Bash ist gesetzt)', 'ja', 'nein'],
            ['`source skript.sh` oder `. skript.sh`', 'nein', 'nein', 'nein', '**ja**'],
          ],
        },
        {
          type: 'flow',
          steps: [
            { icon: '🍴', title: 'fork', text: 'Die Shell erzeugt einen Kind-Prozess.' },
            { icon: '🔐', title: 'Rechte prüfen', text: 'Der Kernel (Kern des Betriebssystems) prüft das `x`-Recht.' },
            { icon: '📜', title: 'Kernel liest #!', text: 'Er findet `/bin/bash` in Zeile 1.' },
            { icon: '🐚', title: 'Interpreter', text: 'Eine neue Bash startet mit dem Skript.' },
            { icon: '▶️', title: 'Zeilen', text: 'Sie führt Zeile für Zeile aus.' },
            { icon: '🏁', title: 'Exit-Code', text: 'Zahl 0–255 geht zurück an deine Shell.' },
          ],
        },
        {
          type: 'trace',
          title: './wechsel.sh – was passiert im Kind-Prozess?',
          code: '#!/bin/bash\necho "Start"\ncd /var/log\npwd\nexit 3',
          steps: [
            { line: 1, note: 'Der Kernel liest den Shebang und startet `/bin/bash` als Kind-Prozess.', vars: { PWD: '/home/lernende' } },
            { line: 2, note: 'Ausgabe erscheint im Terminal.', vars: { PWD: '/home/lernende' }, out: 'Start' },
            { line: 3, note: 'Nur das **Kind** wechselt das Verzeichnis.', vars: { PWD: '/var/log' }, out: 'Start' },
            { line: 4, note: '`pwd` zeigt den Ort des Kindes.', vars: { PWD: '/var/log' }, out: 'Start\n/var/log' },
            { line: 5, note: 'Das Kind endet mit Exit-Code 3. Deine Shell steht weiter in `/home/lernende`, `$?` ist 3.', vars: { PWD: '/home/lernende', '?': '3' }, out: 'Start\n/var/log' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Vorsicht mit source und exit',
          md: 'Bei `source` laufen die Zeilen in *deiner* Shell. Ein `exit` darin beendet also dein Terminal. Nutze `source` für Dateien, die Einstellungen setzen – etwa `source ~/.bashrc`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-start-1',
            kind: 'predict',
            title: 'bash oder source?',
            prompt: '`farbe.sh` enthält nur die Zeile `farbe=blau`. Sie setzt eine **Variable** namens `farbe`; `$farbe` liest ihren Wert, eine nicht gesetzte Variable ist leer (mehr dazu in Einheit 3). Was wird ausgegeben?',
            setup: { files: { 'farbe.sh': 'farbe=blau\n' } },
            code: 'bash farbe.sh\necho "[$farbe]"\nsource farbe.sh\necho "[$farbe]"',
            expected: '[]\n[blau]',
            options: ['[]\n[blau]', '[blau]\n[blau]', '[]\n[]', '[blau]\n[]'],
            hints: ['`bash farbe.sh` startet einen Kind-Prozess. Was passiert mit dessen Variablen, wenn er endet?'],
            explanation: 'Der Kind-Prozess setzt `farbe` nur für sich selbst und endet dann. `source` führt die Zeile in deiner Shell aus – danach ist `farbe` gesetzt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-start-2',
            kind: 'terminal',
            title: 'Wirklich wechseln',
            prompt: 'Das Skript `zu-den-logs.sh` enthält `cd /var/log`. Starte es so, dass **dein** Terminal danach in `/var/log` steht.',
            setup: { files: { 'zu-den-logs.sh': '#!/bin/bash\ncd /var/log\n' } },
            checks: [{ label: 'Dein Terminal steht in `/var/log`', type: 'cwd', path: '/var/log' }],
            solution: ['source zu-den-logs.sh'],
            hints: ['Mit `./` oder `bash` wechselt nur ein Kind-Prozess.', '`source zu-den-logs.sh` oder kurz `. zu-den-logs.sh`'],
            explanation: 'Nur mit `source` (oder `.`) laufen die Befehle in deiner aktuellen Shell. Darum funktioniert ein `cd` in einem normal gestarteten Skript nie „nach außen“.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-start-3',
            kind: 'order',
            title: 'Was passiert bei ./skript.sh?',
            prompt: 'Bringe die Schritte in die richtige Reihenfolge.',
            lines: [
              'Die Shell erzeugt einen Kind-Prozess (fork)',
              'Der Kernel prüft das Ausführungsrecht',
              'Der Kernel liest die Shebang-Zeile',
              'Der Interpreter /bin/bash startet',
              'Die Zeilen des Skripts laufen nacheinander',
              'Der Exit-Code geht an die aufrufende Shell zurück',
            ],
            hints: ['Zuerst entsteht der neue Prozess, dann wird geprüft, dann gestartet, dann gearbeitet.'],
            explanation: 'Fehlt das `x`-Recht, bricht der Kernel ab, bevor das Skript startet – die Meldung lautet „Permission denied“. Der Exit-Code steht danach in `$?`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-start-4',
            kind: 'predict',
            title: 'Exit-Code abholen',
            prompt: '`pruefe.sh` endet mit `exit 4`. Was gibt dieser Code aus?',
            setup: { files: { 'pruefe.sh': '#!/bin/bash\necho "Prüfe Dateien"\nexit 4\necho "Fertig"\n' } },
            code: 'bash pruefe.sh\necho "Exit-Code: $?"',
            expected: 'Prüfe Dateien\nExit-Code: 4',
            options: ['Prüfe Dateien\nExit-Code: 4', 'Prüfe Dateien\nFertig\nExit-Code: 0', 'Prüfe Dateien\nExit-Code: 0', 'Prüfe Dateien\nFertig\nExit-Code: 4'],
            hints: ['`exit` beendet das Skript sofort.'],
            explanation: 'Nach `exit 4` läuft keine Zeile mehr. `$?` enthält den Exit-Code des zuletzt beendeten Befehls – hier 4. 0 bedeutet Erfolg, alles andere einen Fehler.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-start-5',
            kind: 'multi',
            title: 'Ohne x-Recht',
            prompt: '`info.sh` hat **kein** Ausführungsrecht. Welche Aufrufe funktionieren trotzdem?',
            options: ['`bash info.sh`', '`source info.sh`', '`. info.sh`', '`./info.sh`', '`info.sh`'],
            answers: [0, 1, 2],
            hints: ['Bei welchen Aufrufen liest ein *bereits laufendes* Programm die Datei nur?'],
            explanation: 'Bei `bash` und `source` liest Bash die Datei wie einen Text – dafür reicht das Leserecht. `./info.sh` braucht das `x`-Recht, und `info.sh` ohne Pfad wird im PATH gesucht.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u02-l5',
      title: 'Der PATH',
      blocks: [
        { type: 'diagram', name: 'path-lookup', caption: 'Die Shell klappert die Ordner im PATH der Reihe nach ab' },
        {
          type: 'pipeline',
          input: { label: '$PATH', text: '/home/lernende/.local/bin:/usr/local/bin:/usr/bin:/bin' },
          stages: [
            {
              cmd: 'echo "$PATH" | tr \':\' \'\\n\'',
              note: 'Doppelpunkte durch Zeilenumbrüche ersetzen – so wird die Liste lesbar. Pipe `|` und `tr` lernst du in Einheit 7 kennen.',
              out: '/home/lernende/.local/bin\n/usr/local/bin\n/usr/bin\n/bin',
            },
          ],
        },
        {
          type: 'text',
          md: '`PATH` ist eine **Umgebungsvariable** – ein benannter Wert, den die Shell auch an gestartete Programme weitergibt. Sie enthält eine Liste von Ordnern, getrennt durch `:`. Tippst du einen Befehl ohne `/`, sucht die Shell ihn in genau diesen Ordnern – im aktuellen Verzeichnis sucht sie **nicht**.',
        },
        {
          type: 'compare',
          items: [
            { label: 'Ohne Pfad', code: 'hallo.sh', tone: 'err', md: '`bash: hallo.sh: command not found` – das aktuelle Verzeichnis steht nicht im PATH.' },
            { label: 'Mit Pfad', code: './hallo.sh', tone: 'ok', md: 'Der `/` im Namen sagt: nicht suchen, genau diese Datei nehmen.' },
            { label: 'Im PATH installiert', code: 'hallo', tone: 'ok', md: 'Liegt das Skript in `~/.local/bin`, findest du es von überall – ganz ohne Pfad.' },
          ],
        },
        {
          type: 'anatomy',
          title: 'Den PATH erweitern',
          parts: [
            { label: 'export', color: 'teal', code: 'export', note: 'Gibt den neuen Wert auch an Programme weiter, die du ab jetzt startest.' },
            { label: 'Variable', color: 'purple', code: ' PATH=', note: '`PATH` bekommt einen neuen Wert. Um `=` steht kein Leerzeichen.' },
            { label: 'Neuer Ordner', color: 'orange', code: '"$HOME/.local/bin', note: '`$HOME` ist dein Home-Verzeichnis. In Anführungszeichen ersetzt die Shell `~` nicht, daher `$HOME`.' },
            { label: 'Trenner', color: 'gray', code: ':', note: 'Trennt die Ordner der Liste.' },
            { label: 'Alter Wert', color: 'blue', code: '$PATH"', note: 'Der bisherige Inhalt. Ohne ihn wären alle Systemordner weg.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Eigenes Werkzeug installieren',
          setup: { files: { 'hallo.sh': '#!/bin/bash\necho "Hallo"\n' } },
          steps: [
            { cmd: 'mkdir -p ~/.local/bin' },
            { cmd: 'cp hallo.sh ~/.local/bin/hallo' },
            { cmd: 'chmod +x ~/.local/bin/hallo' },
            { cmd: 'export PATH="$HOME/.local/bin:$PATH"' },
            { cmd: 'cd /tmp' },
            { cmd: 'hallo', out: 'Hallo' },
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dauerhaft machen',
          md: 'Ein `export` gilt nur bis zum Schließen des Terminals. Damit `~/.local/bin` immer im PATH ist, schreibe die `export`-Zeile ans Ende von `~/.bashrc`. Viele Distributionen erledigen das schon von selbst, sobald der Ordner existiert.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-path-1',
            kind: 'quiz',
            title: 'Warum ./ ?',
            prompt: 'Warum musst du `./hallo.sh` statt nur `hallo.sh` schreiben?',
            options: [
              'Die Shell sucht Befehle ohne `/` nur in den Ordnern des PATH – das aktuelle Verzeichnis gehört nicht dazu.',
              '`./` gibt dem Skript das Ausführungsrecht.',
              '`./` sagt der Shell, dass es sich um ein Bash-Skript handelt.',
              'Ohne `./` würde das Skript als Text angezeigt statt ausgeführt.',
            ],
            answer: 0,
            hints: ['Denk an das Diagramm oben.'],
            explanation: 'Das ist ein Sicherheitsmerkmal: Niemand kann dir ein Programm namens `ls` in einen Ordner legen, das du versehentlich statt des echten `ls` startest.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-path-2',
            kind: 'fill',
            title: 'PATH erweitern',
            prompt: 'Ergänze die Zeile so, dass `~/.local/bin` **vorne** in den PATH kommt und die bisherigen Ordner erhalten bleiben.',
            code: 'export PATH="{{$HOME/.local/bin|/home/lernende/.local/bin}}:{{$PATH}}"',
            hints: ['In doppelten Anführungszeichen wird `~` nicht ersetzt – nimm `$HOME`.', 'Hinter den Doppelpunkt gehört der alte Wert: `$PATH`.'],
            explanation: 'Ohne `:$PATH` am Ende würdest du alle Systemordner aus dem PATH werfen – danach fände die Shell nicht einmal mehr `ls`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-path-3',
            kind: 'multi',
            title: 'Stimmt das?',
            prompt: 'Welche Aussagen über den PATH sind richtig?',
            options: [
              'Die Ordner sind durch Doppelpunkte getrennt.',
              'Die Shell nimmt den ersten Treffer in der Reihenfolge der Liste.',
              'Ein Befehl mit `/` im Namen wird nicht im PATH gesucht.',
              'Das aktuelle Verzeichnis wird immer zuerst durchsucht.',
              'Ein `export PATH=…` im Terminal gilt für alle zukünftigen Terminals.',
            ],
            answers: [0, 1, 2],
            hints: ['Was passiert mit Variablen, wenn du das Terminal schließt?'],
            explanation: 'Das aktuelle Verzeichnis steht standardmäßig gar nicht im PATH. Und ein `export` wirkt nur in der laufenden Shell und ihren Kind-Prozessen – dauerhaft wird es erst über `~/.bashrc`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-path-4',
            kind: 'terminal',
            title: 'Dein eigener Befehl',
            prompt: 'Mach aus `gruss.sh` einen Befehl `gruss`, den du ohne Pfad aufrufen kannst:\n\n1. Ordner `~/.local/bin` anlegen\n2. `gruss.sh` als `~/.local/bin/gruss` dorthin kopieren\n3. ausführbar machen\n4. `~/.local/bin` vorn in den PATH aufnehmen\n5. `gruss` aufrufen',
            setup: { files: { 'gruss.sh': '#!/bin/bash\necho "Moin aus dem PATH"\n' } },
            checks: [
              { label: '`~/.local/bin/gruss` existiert', type: 'exists', path: '.local/bin/gruss', kind: 'file' },
              { label: '`gruss` ist ausführbar', type: 'executable', path: '.local/bin/gruss' },
              { label: '`gruss` ohne Pfad aufgerufen', type: 'commandUsed', pattern: '^\\s*gruss\\s*$' },
              { label: 'Ausgabe „Moin aus dem PATH“', type: 'outputContains', text: 'Moin aus dem PATH' },
            ],
            solution: [
              'mkdir -p ~/.local/bin',
              'cp gruss.sh ~/.local/bin/gruss',
              'chmod +x ~/.local/bin/gruss',
              'export PATH="$HOME/.local/bin:$PATH"',
              'gruss',
            ],
            hints: [
              'Die Schritte entsprechen genau der Demo oben.',
              '`export PATH="$HOME/.local/bin:$PATH"` – danach `gruss`.',
            ],
            explanation: 'Werkzeuge ohne `.sh`-Endung fühlen sich an wie echte Befehle. Die Shell interessiert die Endung ohnehin nicht – sie folgt dem Shebang.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u02-l6',
      title: 'Praxis',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '✍️', title: 'Schreiben', text: 'Here-Doc oder Editor' },
            { icon: '#!', title: 'Shebang + Kopf', text: 'Interpreter und Zweck' },
            { icon: '🔐', title: 'chmod +x', text: 'ausführbar machen' },
            { icon: '▶️', title: 'Starten', text: '`./skript.sh`' },
            { icon: '✅', title: 'Prüfen', text: 'Ausgabe und `$?`' },
          ],
        },
        {
          type: 'text',
          md: 'Zeit für eigene Skripte. Denk an Shebang und Kopfkommentar – die Tests prüfen das mit.',
        },
        {
          type: 'cards',
          columns: 3,
          items: [
            { icon: '#!', title: 'Zeile 1', md: '`#!/bin/bash` – ohne Leerzeile davor.', tone: 'info' },
            { icon: '💬', title: 'Kopfkommentar', md: 'Was tut das Skript, wie ruft man es auf?', tone: 'neutral' },
            { icon: '🗣️', title: 'Rückmeldung', md: 'Eine Zeile Ausgabe sagt, dass alles geklappt hat.', tone: 'ok' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-praxis-1',
            kind: 'script',
            title: 'Systeminfo',
            prompt: 'Schreibe `info.sh`. Es soll mit Shebang und Kopfkommentar beginnen und dann ausgeben:\n\n1. die Überschrift `=== Systeminfo ===`\n2. den Benutzernamen (Befehl `whoami`)\n3. den Rechnernamen (`hostname`)\n4. das aktuelle Verzeichnis (`pwd`)',
            fileName: 'info.sh',
            starter: '#!/bin/bash\n# TODO: Kopfkommentar\n# TODO: Überschrift und drei Befehle\n',
            solution: '#!/bin/bash\n# info.sh – zeigt Benutzer, Rechner und aktuelles Verzeichnis\n# Aufruf: ./info.sh\necho "=== Systeminfo ==="\nwhoami\nhostname\npwd\n',
            tests: [
              {
                name: 'Gibt Überschrift, Benutzer, Rechner und Ort aus',
                expectStdout: '=== Systeminfo ===\nlernende\nlinux-labor\n/home/lernende',
                expectExit: 0,
              },
            ],
            requires: [
              { pattern: '^#!\\s*/(usr/)?bin/(env\\s+)?bash', message: 'Beginne mit dem Shebang.' },
              { pattern: '\\n#\\s+\\S', message: 'Füge einen Kopfkommentar hinzu, der das Skript beschreibt (z. B. `# info.sh – …`).' },
              { pattern: 'whoami', message: 'Nutze `whoami` für den Benutzernamen.' },
            ],
            hints: ['Jede Information ist ein eigener Befehl in einer eigenen Zeile.', 'Die Überschrift kommt per `echo "=== Systeminfo ==="`.'],
            explanation: 'Ein Skript darf ganz normale Befehle enthalten – ihre Ausgaben erscheinen nacheinander. Daraus entsteht mit wenig Aufwand ein kleines Diagnosewerkzeug.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-praxis-2',
            kind: 'terminal',
            title: 'Vom Text zum Werkzeug',
            prompt: 'Baue komplett im Terminal ein Skript `zaehler.sh`:\n\n1. Lege es per Here-Doc an. Inhalt: Shebang, ein Kommentar und der Befehl `wc -l liste.txt`.\n2. Mache es ausführbar.\n3. Starte es mit `./zaehler.sh`.',
            setup: { files: { 'liste.txt': 'Äpfel\nBirnen\nKirschen\n' } },
            checks: [
              { label: 'Shebang in `zaehler.sh`', type: 'fileContains', path: 'zaehler.sh', text: '#!/bin/bash' },
              { label: 'Befehl `wc -l liste.txt` enthalten', type: 'fileContains', path: 'zaehler.sh', text: 'wc -l liste.txt' },
              { label: '`zaehler.sh` ist ausführbar', type: 'executable', path: 'zaehler.sh' },
              { label: 'Ausgabe `3 liste.txt`', type: 'outputContains', text: '3 liste.txt' },
            ],
            solution: [
              "cat > zaehler.sh <<'EOF'\n#!/bin/bash\n# zaehler.sh – zählt die Zeilen in liste.txt\nwc -l liste.txt\nEOF",
              'chmod +x zaehler.sh',
              './zaehler.sh',
            ],
            hints: [
              "Starte mit `cat > zaehler.sh <<'EOF'`.",
              'Nach der Zeile `EOF` folgen `chmod +x zaehler.sh` und `./zaehler.sh`.',
            ],
            explanation: 'Das ist der ganze Weg vom Text zum Werkzeug: Datei schreiben, Recht setzen, starten. Den gleichen Ablauf nutzt du später für jedes Skript.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u02-praxis-3',
            kind: 'script',
            title: 'Projekt-Generator',
            prompt: 'Schreibe `neues-projekt.sh`. Es soll anlegen:\n\n- die Ordner `projekt/src` und `projekt/docs`\n- die Datei `projekt/README.md` mit der Zeile `# Mein Projekt`\n\nAm Ende gibt es `Projekt angelegt` aus.',
            fileName: 'neues-projekt.sh',
            starter: '#!/bin/bash\n# neues-projekt.sh – legt ein leeres Projekt an\n# TODO: Ordner anlegen\n# TODO: README.md schreiben\n# TODO: Rückmeldung ausgeben\n',
            solution: '#!/bin/bash\n# neues-projekt.sh – legt ein leeres Projekt an\nmkdir -p projekt/src projekt/docs\necho "# Mein Projekt" > projekt/README.md\necho "Projekt angelegt"\n',
            tests: [
              {
                name: 'Legt Ordner und README an',
                expectStdout: 'Projekt angelegt',
                expectExit: 0,
                expectFiles: [
                  { path: 'projekt/src', exists: true },
                  { path: 'projekt/docs', exists: true },
                  { path: 'projekt/README.md', contains: '# Mein Projekt' },
                ],
              },
            ],
            hints: [
              '`mkdir -p` legt beide Unterordner samt `projekt` an.',
              'Die README entsteht mit `echo "# Mein Projekt" > projekt/README.md` – in Anführungszeichen ist `#` kein Kommentar.',
            ],
            explanation: 'Ohne Anführungszeichen wäre alles ab `#` ein Kommentar – auch die Umleitung. `echo` gäbe nur eine leere Zeile aus, und `README.md` entstünde gar nicht. Genau solche Details machen Skripte zuverlässig.',
          },
        },
      ],
    },
  ],
};
