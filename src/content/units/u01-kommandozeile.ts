import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u01',
  number: 1,
  title: 'Die Kommandozeile',
  subtitle: 'Terminal, Pfade und die wichtigsten Befehle für Dateien und Ordner',
  icon: '🖥️',
  color: 'teal',
  minutes: 60,
  lessons: [
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u01-l1',
      title: 'Terminal, Shell und Prompt',
      blocks: [
        {
          type: 'cards',
          columns: 3,
          items: [
            {
              icon: '🪟',
              title: 'Terminal',
              md: 'Das Fenster, in das du tippst. Es zeigt nur Text an und leitet deine Tastendrücke weiter.',
              tone: 'info',
            },
            {
              icon: '🧠',
              title: 'Shell',
              md: 'Das Programm *im* Terminal, das deine Befehle versteht und ausführt. Unter Linux meist **Bash**.',
              tone: 'ok',
            },
            {
              icon: '💲',
              title: 'Prompt',
              md: 'Die Eingabeaufforderung. Die Shell schreibt sie hin, wenn sie auf deinen nächsten Befehl wartet.',
              tone: 'neutral',
            },
          ],
        },
        {
          type: 'flow',
          steps: [
            { icon: '⌨️', title: 'Du tippst', text: '`pwd` + Enter' },
            { icon: '🪟', title: 'Terminal', text: 'reicht den Text an die Shell' },
            { icon: '🧠', title: 'Shell', text: 'zerlegt die Zeile und startet das Programm' },
            { icon: '📤', title: 'Ausgabe', text: 'erscheint im Terminal' },
            { icon: '💲', title: 'Neuer Prompt', text: 'die Shell wartet wieder' },
          ],
        },
        {
          type: 'text',
          md: 'Ein Prompt verrät dir auf einen Blick, *wer* du bist, *auf welchem Rechner* du arbeitest und *wo* du gerade im Dateisystem stehst. Im Shell-Labor sieht er so aus:',
        },
        {
          type: 'anatomy',
          title: 'Der Prompt, aufgeschlüsselt',
          parts: [
            { label: 'Benutzer', color: 'teal', code: 'lernende', note: 'Unter diesem Namen bist du angemeldet (`whoami`).' },
            { label: 'Trenner', color: 'gray', code: '@', note: 'Gelesen als „at“: Benutzer *auf* Rechner.' },
            { label: 'Rechnername', color: 'purple', code: 'linux-labor', note: 'Der Name des Computers (`hostname`).' },
            { label: 'Trenner', color: 'gray', code: ':', note: 'Trennt Rechner und Ort.' },
            { label: 'Ort', color: 'orange', code: '~', note: 'Das aktuelle Verzeichnis. `~` ist die Abkürzung für dein Home-Verzeichnis.' },
            { label: 'Prompt-Zeichen', color: 'green', code: '$', note: '`$` = normaler Benutzer, `#` = Administrator (root).' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Wer, wo, welcher Rechner?',
          steps: [
            { cmd: 'whoami', out: 'lernende' },
            { cmd: 'hostname', out: 'linux-labor' },
            { cmd: 'pwd', out: '/home/lernende' },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-prompt-1',
            kind: 'quiz',
            title: 'Prompt lesen',
            prompt: 'Dein Prompt lautet `lernende@linux-labor:/etc$`. Was sagt dir der Teil `/etc`?',
            options: [
              'Du befindest dich gerade im Verzeichnis `/etc`.',
              'Der Rechner heißt `/etc`.',
              'Du bist als Administrator angemeldet.',
              'Der nächste Befehl wird in `/etc` gespeichert.',
            ],
            answer: 0,
            hints: ['Zwischen `:` und `$` steht der Ort.'],
            explanation: 'Zwischen Doppelpunkt und `$` zeigt der Prompt das aktuelle Verzeichnis. Steht dort `~`, bist du in deinem Home-Verzeichnis.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-prompt-2',
            kind: 'match',
            title: 'Begriffe zuordnen',
            prompt: 'Ordne jedem Begriff die passende Beschreibung zu.',
            pairs: [
              { left: 'Terminal', right: 'Fenster, das Text anzeigt und Tastendrücke weiterreicht' },
              { left: 'Shell', right: 'Programm, das Befehle versteht und ausführt' },
              { left: 'Prompt', right: 'Zeigt an, dass die Shell auf Eingabe wartet' },
              { left: 'Bash', right: 'Die verbreitetste Shell unter Linux' },
            ],
            hints: ['Das Terminal ist nur die „Hülle“, die Shell das „Gehirn“.'],
            explanation: 'Terminal und Shell werden im Alltag oft verwechselt. Das Terminal ist die Anzeige, die Shell (meist Bash) interpretiert deine Eingaben.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-prompt-3',
            kind: 'terminal',
            title: 'Stell dich vor',
            prompt: 'Finde mit zwei Befehlen heraus, unter welchem Benutzernamen du angemeldet bist und wie der Rechner heißt.',
            checks: [
              { label: '`whoami` ausgeführt', type: 'commandUsed', pattern: '^\\s*whoami\\b' },
              { label: '`hostname` ausgeführt', type: 'commandUsed', pattern: '^\\s*hostname\\b' },
              { label: 'Benutzername erscheint in der Ausgabe', type: 'outputContains', text: 'lernende' },
              { label: 'Rechnername erscheint in der Ausgabe', type: 'outputContains', text: 'linux-labor' },
            ],
            solution: ['whoami', 'hostname'],
            hints: ['Der erste Befehl fragt wörtlich „Wer bin ich?“.', 'Tippe `whoami` und danach `hostname`.'],
            explanation: '`whoami` gibt den Benutzernamen aus, `hostname` den Rechnernamen – genau die beiden Teile, die auch im Prompt stehen.',
          },
        },
        { type: 'heading', text: 'Aufbau eines Befehls' },
        {
          type: 'anatomy',
          title: 'Befehl, Optionen, Argumente',
          parts: [
            { label: 'Befehl', color: 'teal', code: 'ls', note: 'Das Programm, das laufen soll. Steht immer vorn.' },
            { label: 'Kurzoption', color: 'orange', code: ' -l', note: 'Ein Bindestrich, ein Buchstabe. Ändert das Verhalten: hier „lange Liste“.' },
            { label: 'Langoption', color: 'purple', code: ' --all', note: 'Zwei Bindestriche, ein Wort. Gleich wie `-a`: auch versteckte Dateien zeigen.' },
            { label: 'Argument', color: 'blue', code: ' /etc', note: 'Worauf der Befehl wirkt – hier das Verzeichnis `/etc`.' },
          ],
        },
        {
          type: 'compare',
          items: [
            { label: 'Einzeln', code: 'ls -l -a', tone: 'ok', md: 'Zwei Kurzoptionen, je mit eigenem Bindestrich.' },
            { label: 'Zusammengefasst', code: 'ls -la', tone: 'ok', md: 'Kurzoptionen darfst du hinter einem Bindestrich bündeln.' },
            { label: 'Falsch', code: 'ls - la', tone: 'err', md: 'Das Leerzeichen trennt: `-` und `la` werden zu zwei Argumenten.' },
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Leerzeichen trennen',
          md: 'Die Shell zerlegt deine Zeile an Leerzeichen in **Wörter**. Das erste Wort ist der Befehl, die übrigen sind Optionen und Argumente. Mehrere Leerzeichen hintereinander zählen wie eines.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-befehl-1',
            kind: 'quiz',
            title: 'Was ist das Argument?',
            prompt: 'Im Befehl `head -n 3 einkauf.txt` – welcher Teil ist das Argument, also die Datei, auf die `head` wirkt?',
            options: ['`einkauf.txt`', '`head`', '`-n`', '`3`'],
            answer: 0,
            hints: ['`-n 3` gehört zusammen: Option mit Wert.'],
            explanation: '`head` ist der Befehl, `-n 3` eine Option mit Wert („3 Zeilen“), `einkauf.txt` das Argument.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-befehl-2',
            kind: 'multi',
            title: 'Gleichwertige Schreibweisen',
            prompt: 'Welche Befehle bewirken dasselbe wie `ls -l -a`? Wähle alle passenden.',
            options: ['`ls -la`', '`ls -al`', '`ls -l --all`', '`ls - la`', '`ls -l-a`'],
            answers: [0, 1, 2],
            hints: ['Kurzoptionen lassen sich bündeln, die Reihenfolge ist egal.', '`--all` ist die Langform von `-a`.'],
            explanation: '`-la`, `-al` und `-l --all` sind gleichwertig. Bei `- la` trennt das Leerzeichen den Bindestrich ab, `-l-a` würde als Bündel aus `l`, `-` und `a` gelesen und ist ungültig.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-befehl-3',
            kind: 'predict',
            title: 'Leerzeichen zählen',
            prompt: '`echo` gibt einfach seine Argumente als Text aus. Was gibt dieser Befehl aus?',
            code: 'echo   Hallo      Welt',
            expected: 'Hallo Welt',
            options: ['Hallo Welt', 'Hallo      Welt', '  Hallo      Welt', 'HalloWelt'],
            hints: ['Die Shell zerlegt die Zeile in Wörter.'],
            explanation: 'Die Shell zerlegt die Zeile in die Wörter `echo`, `Hallo` und `Welt`. `echo` gibt seine Argumente mit genau einem Leerzeichen dazwischen aus.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u01-l2',
      title: 'Dateisystem und Pfade',
      blocks: [
        { type: 'diagram', name: 'fs-hierarchy', caption: 'Alles hängt an einer Wurzel: `/`' },
        {
          type: 'text',
          md: 'Linux hat genau einen Verzeichnisbaum. Er beginnt bei der **Wurzel** `/`. Ein **Pfad** beschreibt den Weg zu einer Datei, die Ordner werden mit `/` getrennt.',
        },
        {
          type: 'fsTree',
          title: 'Dein Home-Verzeichnis im Baum',
          root: {
            name: '/',
            children: [
              { name: 'etc', children: [{ name: 'hostname' }, { name: 'passwd' }], note: 'Konfiguration' },
              {
                name: 'home',
                children: [
                  {
                    name: 'lernende',
                    note: '~ (dein Home)',
                    children: [
                      { name: 'projekte', children: [{ name: 'web', children: [{ name: 'index.html' }] }] },
                      { name: 'notizen.txt' },
                    ],
                  },
                ],
              },
              { name: 'tmp', children: [], note: 'Temporäres' },
              { name: 'var', children: [{ name: 'log', children: [{ name: 'syslog' }] }] },
            ],
          },
          highlight: ['/home/lernende/projekte/web/index.html'],
        },
        {
          type: 'compare',
          items: [
            {
              label: 'Absoluter Pfad',
              code: '/home/lernende/projekte/web/index.html',
              tone: 'info',
              md: 'Beginnt mit `/`. Gilt immer, egal wo du gerade stehst.',
            },
            {
              label: 'Relativer Pfad',
              code: 'projekte/web/index.html',
              tone: 'ok',
              md: 'Beginnt **nicht** mit `/`. Gilt ab dem aktuellen Verzeichnis – hier ab `/home/lernende`.',
            },
          ],
        },
        {
          type: 'table',
          head: ['Kürzel', 'Bedeutung', 'Beispiel'],
          rows: [
            ['`/`', 'Wurzel des Dateisystems', '`cd /`'],
            ['`~`', 'Dein Home-Verzeichnis (`/home/lernende`)', '`cd ~/projekte`'],
            ['`.`', 'Das aktuelle Verzeichnis', '`ls .`'],
            ['`..`', 'Das übergeordnete Verzeichnis', '`cd ..`'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-pfad-1',
            kind: 'quiz',
            title: 'Absolut oder relativ?',
            prompt: 'Welcher dieser Pfade ist **absolut**?',
            options: ['`/var/log/syslog`', '`var/log/syslog`', '`./syslog`', '`../log/syslog`'],
            answer: 0,
            hints: ['Achte auf das allererste Zeichen.'],
            explanation: 'Nur Pfade, die mit `/` beginnen, sind absolut. Alle anderen werden ab dem aktuellen Verzeichnis gelesen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-pfad-2',
            kind: 'predict',
            title: 'Zwei Ebenen hoch',
            prompt: 'Was gibt `pwd` am Ende aus?',
            setup: { dirs: ['projekte/web/css'] },
            code: 'cd /home/lernende/projekte/web/css\ncd ../..\npwd',
            expected: '/home/lernende/projekte',
            options: ['/home/lernende/projekte', '/home/lernende/projekte/web', '/home/lernende', '/home'],
            hints: ['Jedes `..` geht eine Ebene nach oben.'],
            explanation: 'Von `…/web/css` führt das erste `..` nach `…/web`, das zweite nach `…/projekte`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-pfad-3',
            kind: 'fill',
            title: 'Pfade ergänzen',
            prompt: 'Du stehst in `/home/lernende`. `cat datei` gibt den Inhalt einer Datei aus. Ergänze die Pfade so, dass beide Befehle die Datei `/etc/hostname` ausgeben – einmal absolut, einmal relativ.',
            code: 'cd /home/lernende\ncat {{/etc/hostname}}\ncat {{../../etc/hostname}}',
            hints: ['Der absolute Pfad beginnt mit `/`.', 'Von `lernende` brauchst du zwei Mal `..`, um bei `/` anzukommen.'],
            explanation: '`/etc/hostname` gilt von überall. Relativ geht es von `lernende` über `home` bis `/` und von dort nach `etc`, also `../../etc/hostname`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-pfad-4',
            kind: 'terminal',
            title: 'Tief hinein',
            prompt: 'Wechsle mit **einem** `cd`-Befehl in den Ordner `css` (er liegt in `projekte/website/`). Prüfe danach mit `pwd`, wo du bist.',
            setup: { dirs: ['projekte/website/css', 'projekte/website/bilder'] },
            checks: [
              { label: 'Du stehst in `/home/lernende/projekte/website/css`', type: 'cwd', path: '/home/lernende/projekte/website/css' },
              { label: '`pwd` ausgeführt', type: 'commandUsed', pattern: '^\\s*pwd\\b' },
            ],
            solution: ['cd projekte/website/css', 'pwd'],
            hints: ['Du kannst mehrere Ordner in einem Pfad aneinanderhängen.', '`cd projekte/website/css`'],
            explanation: 'Ein relativer Pfad darf beliebig viele Ordner enthalten. Mit `cd ~/projekte/website/css` wäre es von überall aus gegangen.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u01-l3',
      title: 'Navigieren: pwd, cd, ls',
      blocks: [
        {
          type: 'cards',
          columns: 3,
          items: [
            { icon: '📍', title: 'pwd', md: '*print working directory* – zeigt, wo du gerade stehst.' },
            { icon: '🚶', title: 'cd', md: '*change directory* – wechselt den Ort. Ohne Argument geht es nach Hause.' },
            { icon: '👀', title: 'ls', md: '*list* – zeigt, was in einem Verzeichnis liegt.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Ein kleiner Rundgang',
          setup: { files: { 'notizen.txt': 'Linux lernen\n' }, dirs: ['projekte'] },
          steps: [
            { cmd: 'pwd', out: '/home/lernende' },
            { cmd: 'ls', out: 'notizen.txt  projekte' },
            { cmd: 'cd projekte' },
            { cmd: 'pwd', out: '/home/lernende/projekte' },
            { cmd: 'cd' },
            { cmd: 'pwd', out: '/home/lernende' },
          ],
        },
        {
          type: 'text',
          md: 'Dateien, deren Name mit einem Punkt beginnt, sind **versteckt**. `ls` zeigt sie nur mit der Option `-a`. Mit `-l` bekommst du die **lange Liste** mit Rechten, Größe und Datum.',
        },
        {
          type: 'terminalDemo',
          title: 'ls -la zeigt alles',
          illustrative: true,
          steps: [
            {
              cmd: 'ls -la',
              out: 'total 20\ndrwxr-xr-x 3 lernende lernende 4096 Dec 15 09:12 .\ndrwxr-xr-x 3 root     root     4096 Dec  1 08:00 ..\n-rw-r--r-- 1 lernende lernende  220 Dec  1 08:00 .bashrc\n-rw-r--r-- 1 lernende lernende   13 Dec 15 09:10 notizen.txt\ndrwxr-xr-x 3 lernende lernende 4096 Dec 15 09:12 projekte',
            },
          ],
        },
        {
          type: 'table',
          head: ['Befehl', 'Wirkung'],
          rows: [
            ['`ls`', 'Inhalt des aktuellen Verzeichnisses'],
            ['`ls -a`', 'auch versteckte Einträge (`.bashrc`, `.` und `..`)'],
            ['`ls -l`', 'lange Liste: Typ, Rechte, Besitzer, Größe, Datum'],
            ['`ls -la /etc`', 'lange Liste mit versteckten Einträgen von `/etc`'],
            ['`cd`', 'zurück ins Home-Verzeichnis'],
            ['`cd -`', 'zurück zum vorherigen Verzeichnis'],
          ],
        },
        {
          type: 'playground',
          title: 'Schau dich um',
          md: 'Probiere die Befehle in Ruhe aus. Hier kann nichts kaputtgehen.',
          setup: {
            files: { 'notizen.txt': 'Shell lernen\n', 'projekte/web/index.html': '<h1>Hallo</h1>\n', '.geheim': 'psst\n' },
          },
          suggestions: ['pwd', 'ls', 'ls -la', 'cd projekte/web', 'cd ..', 'cd', 'ls /etc'],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-nav-1',
            kind: 'predict',
            title: 'Heimweg',
            prompt: 'Was gibt `pwd` am Ende aus?',
            code: 'cd /etc\ncd ..\ncd\npwd',
            expected: '/home/lernende',
            options: ['/home/lernende', '/', '/etc', '/home'],
            hints: ['Was macht `cd` ganz ohne Argument?'],
            explanation: '`cd ..` führt von `/etc` nach `/`. Das letzte `cd` ohne Argument bringt dich aber in jedem Fall zurück ins Home-Verzeichnis.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-nav-2',
            kind: 'terminal',
            title: 'Der versteckte Schatz',
            prompt: 'Im Ordner `schatzkiste` liegt eine versteckte Datei. Lass dir mit `ls` **alle** Einträge des Ordners anzeigen und gib dann den Inhalt der versteckten Datei mit `cat` aus (`cat pfad/zur/datei`).',
            setup: {
              files: {
                'schatzkiste/kiesel.txt': 'Nur Steine.\n',
                'schatzkiste/.gold': 'Gefunden: 100 Goldmünzen\n',
              },
            },
            checks: [
              { label: '`ls` mit Option `-a` benutzt', type: 'commandUsed', pattern: '^\\s*ls\\s+(-\\w*a|--all)' },
              { label: 'Inhalt der versteckten Datei ausgegeben', type: 'outputContains', text: 'Gefunden: 100 Goldmünzen' },
            ],
            solution: ['ls -a schatzkiste', 'cat schatzkiste/.gold'],
            hints: [
              'Versteckte Dateien beginnen mit einem Punkt.',
              '`ls -a schatzkiste` zeigt den Dateinamen, danach `cat schatzkiste/` plus Name.',
            ],
            explanation: 'Ohne `-a` blendet `ls` alles aus, was mit `.` beginnt. So bleiben Einstellungsdateien wie `.bashrc` im Alltag aus dem Blick.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-nav-3',
            kind: 'terminal',
            title: 'Ab zu den Logs',
            prompt: 'Wechsle in das Verzeichnis, in dem Linux seine Protokolldateien ablegt: `/var/log`. Lass dir dort die lange Liste (`-l`) anzeigen.',
            checks: [
              { label: 'Du stehst in `/var/log`', type: 'cwd', path: '/var/log' },
              { label: '`ls -l` benutzt', type: 'commandUsed', pattern: '^\\s*ls\\s+-\\w*l' },
            ],
            solution: ['cd /var/log', 'ls -l'],
            hints: ['Ein absoluter Pfad funktioniert von überall.', '`cd /var/log` und dann `ls -l`.'],
            explanation: '`/var/log` ist ein absoluter Pfad, du kommst damit von jedem Ort direkt ans Ziel. `ls -l` zeigt dir dort Größe und Datum jeder Logdatei.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-nav-4',
            kind: 'quiz',
            title: 'Was zeigt ls -a zusätzlich?',
            prompt: 'Welche Einträge zeigt `ls -a`, die ein einfaches `ls` verschweigt?',
            options: [
              'Einträge, deren Name mit einem Punkt beginnt – auch `.` und `..`',
              'Nur Dateien, die größer als 0 Byte sind',
              'Alle Dateien in allen Unterordnern',
              'Dateien, die anderen Benutzern gehören',
            ],
            answer: 0,
            hints: ['`-a` steht für *all*.'],
            explanation: '`-a` zeigt auch versteckte Einträge. Für Unterordner bräuchtest du `ls -R`, für Größen `ls -l`.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u01-l4',
      title: 'Dateien und Ordner verwalten',
      blocks: [
        {
          type: 'table',
          head: ['Befehl', 'Wirkung'],
          rows: [
            ['`mkdir ordner`', 'Ordner anlegen'],
            ['`mkdir -p a/b/c`', 'Ordner samt fehlender Elternordner anlegen'],
            ['`touch datei`', 'Leere Datei anlegen (oder Zeitstempel erneuern)'],
            ['`cp quelle ziel`', 'Datei kopieren'],
            ['`cp -r ordner kopie`', 'Ordner mit Inhalt kopieren'],
            ['`mv alt neu`', 'Verschieben **oder** umbenennen'],
            ['`rm datei`', 'Datei löschen'],
            ['`rm -r ordner`', 'Ordner mit allem Inhalt löschen'],
            ['`rmdir ordner`', 'Leeren Ordner löschen'],
          ],
        },
        {
          type: 'compare',
          items: [
            {
              label: 'cp – kopieren',
              code: 'cp bericht.txt archiv/',
              tone: 'info',
              md: 'Danach gibt es **zwei** Dateien: das Original und die Kopie in `archiv/`.',
            },
            {
              label: 'mv – verschieben',
              code: 'mv bericht.txt archiv/',
              tone: 'ok',
              md: 'Danach gibt es nur noch **eine** Datei – jetzt in `archiv/`.',
            },
            {
              label: 'mv – umbenennen',
              code: 'mv bericht.txt final.txt',
              tone: 'ok',
              md: 'Ist das Ziel kein Ordner, bekommt die Datei einfach einen neuen Namen.',
            },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Ein Projekt entsteht',
          steps: [
            { cmd: 'mkdir -p projekt/src projekt/docs' },
            { cmd: 'touch projekt/README.md' },
            { cmd: 'cp projekt/README.md projekt/docs/' },
            { cmd: 'ls projekt/docs', out: 'README.md' },
            { cmd: 'mv projekt/docs/README.md projekt/docs/anleitung.md' },
            { cmd: 'ls projekt/docs', out: 'anleitung.md' },
          ],
        },
        {
          type: 'fsTree',
          title: 'Ergebnis',
          root: {
            name: 'projekt',
            children: [
              { name: 'README.md' },
              { name: 'docs', children: [{ name: 'anleitung.md', note: 'umbenannte Kopie' }] },
              { name: 'src', children: [] },
            ],
          },
          highlight: ['projekt/docs/anleitung.md'],
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Kein Papierkorb',
          md: '`rm` löscht sofort und endgültig. Es gibt keine Rückfrage und keinen Papierkorb. Prüfe bei `rm -r` den Pfad lieber zweimal – und tippe niemals `rm -r /` oder `rm -r ~`.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Muster mit *',
          md: '`*` steht für beliebig viele beliebige Zeichen. Die Shell ersetzt `*.txt` vor dem Start des Befehls durch alle passenden Namen, z. B. `ls *.txt`. Prüfe ein Muster immer erst mit `ls`, bevor du es mit `rm` benutzt.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-dateien-1',
            kind: 'terminal',
            title: 'Projektordner anlegen',
            prompt: 'Lege diese Struktur an:\n\n- Ordner `projekt/src`\n- Ordner `projekt/docs`\n- leere Datei `projekt/README.md`',
            checks: [
              { label: '`projekt/src` ist ein Ordner', type: 'exists', path: 'projekt/src', kind: 'dir' },
              { label: '`projekt/docs` ist ein Ordner', type: 'exists', path: 'projekt/docs', kind: 'dir' },
              { label: '`projekt/README.md` ist eine Datei', type: 'exists', path: 'projekt/README.md', kind: 'file' },
            ],
            solution: ['mkdir -p projekt/src projekt/docs', 'touch projekt/README.md'],
            hints: [
              '`mkdir -p` legt fehlende Elternordner gleich mit an.',
              '`mkdir -p projekt/src projekt/docs`, dann `touch projekt/README.md`.',
            ],
            explanation: 'Ohne `-p` müsstest du erst `projekt` und dann die Unterordner anlegen. `touch` erzeugt eine leere Datei. Profi-Kürzel: `mkdir -p projekt/{src,docs}`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-dateien-2',
            kind: 'terminal',
            title: 'Sichern und umbenennen',
            prompt: 'Im Home-Verzeichnis liegt `bericht.txt`.\n\n1. Lege den Ordner `archiv` an.\n2. Kopiere `bericht.txt` als `archiv/bericht-alt.txt` dorthin.\n3. Benenne das Original in `bericht-final.txt` um.',
            setup: { files: { 'bericht.txt': 'Quartal 3: alles im Plan\n' } },
            checks: [
              { label: 'Kopie `archiv/bericht-alt.txt` mit dem Bericht', type: 'fileContains', path: 'archiv/bericht-alt.txt', text: 'Quartal 3' },
              { label: '`bericht-final.txt` existiert', type: 'exists', path: 'bericht-final.txt', kind: 'file' },
              { label: '`bericht.txt` gibt es nicht mehr', type: 'notExists', path: 'bericht.txt' },
            ],
            solution: ['mkdir archiv', 'cp bericht.txt archiv/bericht-alt.txt', 'mv bericht.txt bericht-final.txt'],
            hints: [
              'Erst kopieren, dann umbenennen – sonst ist das Original schon weg.',
              '`cp bericht.txt archiv/bericht-alt.txt`, danach `mv bericht.txt bericht-final.txt`.',
            ],
            explanation: '`cp` kann beim Kopieren gleich einen neuen Namen vergeben. `mv` innerhalb desselben Ordners ist ein Umbenennen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-dateien-3',
            kind: 'terminal',
            title: 'Aufräumen',
            prompt: 'Räume das Home-Verzeichnis auf: Lösche den Ordner `alt` mit seinem ganzen Inhalt und die beiden Dateien `tmp-1.log` und `tmp-2.log`. `wichtig.txt` muss bleiben!',
            setup: {
              files: {
                'alt/entwurf1.txt': 'alt\n',
                'alt/entwurf2.txt': 'noch älter\n',
                'tmp-1.log': 'x\n',
                'tmp-2.log': 'y\n',
                'wichtig.txt': 'Nicht löschen!\n',
              },
            },
            checks: [
              { label: 'Ordner `alt` ist weg', type: 'notExists', path: 'alt' },
              { label: '`tmp-1.log` ist weg', type: 'notExists', path: 'tmp-1.log' },
              { label: '`tmp-2.log` ist weg', type: 'notExists', path: 'tmp-2.log' },
              { label: '`wichtig.txt` ist noch da', type: 'exists', path: 'wichtig.txt', kind: 'file' },
            ],
            solution: ['rm -r alt', 'rm tmp-1.log tmp-2.log'],
            hints: ['Für Ordner mit Inhalt braucht `rm` die Option `-r`.', '`rm -r alt` und `rm tmp-1.log tmp-2.log`.'],
            explanation: '`rm` nimmt beliebig viele Argumente. Mit dem Muster `rm tmp-*.log` hättest du beide Logs auf einmal erwischt – aber prüfe Muster vorher mit `ls tmp-*.log`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-dateien-4',
            kind: 'quiz',
            title: 'mv verstehen',
            prompt: 'Es gibt einen Ordner `fotos`. Was passiert bei `mv urlaub.jpg fotos`?',
            options: [
              '`urlaub.jpg` wird in den Ordner `fotos` verschoben.',
              '`urlaub.jpg` wird in eine Datei namens `fotos` umbenannt und der Ordner überschrieben.',
              '`urlaub.jpg` wird nach `fotos` kopiert, das Original bleibt.',
              'Es gibt einen Fehler, weil `fotos` keine Endung hat.',
            ],
            answer: 0,
            hints: ['Entscheidend ist, ob das Ziel ein vorhandener Ordner ist.'],
            explanation: 'Ist das Ziel ein vorhandener Ordner, verschiebt `mv` die Datei hinein. Nur wenn das Ziel kein Ordner ist, wird umbenannt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-dateien-5',
            kind: 'order',
            title: 'Reihenfolge beim Sichern',
            prompt: 'Du willst `daten.csv` in den Ordner `backup` auslagern, ohne Daten zu riskieren. Bringe die Befehle in eine sichere Reihenfolge.',
            lines: ['mkdir -p backup', 'cp daten.csv backup/', 'ls backup', 'rm daten.csv'],
            hints: ['Löschen kommt immer zuletzt – erst wenn die Kopie sicher da ist.'],
            explanation: 'Erst wenn `ls backup` zeigt, dass die Kopie existiert, ist das Löschen des Originals ungefährlich.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u01-l5',
      title: 'Dateien ansehen',
      blocks: [
        {
          type: 'cards',
          columns: 4,
          items: [
            { icon: '📄', title: 'cat', md: 'Ganze Datei ausgeben.' },
            { icon: '⬆️', title: 'head', md: 'Die ersten Zeilen (Standard: 10, mit `-n 3` drei).' },
            { icon: '⬇️', title: 'tail', md: 'Die letzten Zeilen – ideal für Logdateien.' },
            { icon: '🔢', title: 'wc', md: '*word count*: Zeilen (`-l`), Wörter (`-w`), Bytes (`-c`).' },
          ],
        },
        {
          type: 'compare',
          items: [
            { label: 'head -n 3 einkauf.txt', code: 'Milch\nBrot\nEier', tone: 'info', md: 'Die ersten drei Zeilen der Datei.' },
            { label: 'tail -n 2 einkauf.txt', code: 'Butter\nKaffee', tone: 'info', md: 'Die letzten zwei Zeilen der Datei.' },
            { label: 'wc -l einkauf.txt', code: '5 einkauf.txt', tone: 'info', md: 'Anzahl der Zeilen, dahinter der Dateiname.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'wc zählt dreierlei: Zeilen, Wörter, Bytes',
          setup: { files: { 'einkauf.txt': 'Milch\nBrot\nEier\nButter\nKaffee\n' } },
          steps: [
            { cmd: 'cat einkauf.txt', out: 'Milch\nBrot\nEier\nButter\nKaffee' },
            { cmd: 'wc einkauf.txt', out: ' 5  5 30 einkauf.txt' },
            { cmd: 'wc -w einkauf.txt', out: '5 einkauf.txt' },
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          md: 'Bei großen Dateien flutet `cat` dein Terminal. Schau mit `head` erst einmal hinein. Und `tail -n 20 /var/log/syslog` zeigt dir die jüngsten Ereignisse.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-ansehen-1',
            kind: 'predict',
            title: 'Der Kopf der Liste',
            prompt: 'Was gibt der Befehl aus?',
            setup: { files: { 'einkauf.txt': 'Milch\nBrot\nEier\nButter\nKaffee\n' } },
            code: 'head -n 2 einkauf.txt',
            expected: 'Milch\nBrot',
            hints: ['`-n 2` heißt: zwei Zeilen.'],
            explanation: '`head -n 2` gibt die ersten zwei Zeilen aus und hört dann auf.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-ansehen-2',
            kind: 'predict',
            title: 'Zeilen zählen',
            prompt: 'Was gibt `wc -l` hier aus?',
            setup: { files: { 'gaeste.txt': 'Ada\nLinus\nGrace\nKen\n' } },
            code: 'wc -l gaeste.txt',
            expected: '4 gaeste.txt',
            options: ['4 gaeste.txt', '4', 'gaeste.txt 4', '4 4 20 gaeste.txt'],
            hints: ['Bekommt `wc` einen Dateinamen, nennt es ihn in der Ausgabe.'],
            explanation: '`wc -l datei` schreibt die Zeilenzahl und dahinter den Dateinamen. Nur die Zahl bekommst du mit `wc -l < gaeste.txt` – dazu später mehr.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-ansehen-3',
            kind: 'terminal',
            title: 'Was ist zuletzt passiert?',
            prompt: 'In `server.log` stehen viele Einträge. Gib nur die **letzten 3 Zeilen** aus.',
            setup: {
              files: {
                'server.log':
                  '08:00 Start\n08:05 Anfrage /index\n08:07 Anfrage /kontakt\n08:12 Anfrage /index\n08:30 Warnung: Speicher knapp\n08:31 Fehler: Datenbank nicht erreichbar\n08:32 Neustart\n',
              },
            },
            checks: [
              { label: '`tail` benutzt', type: 'commandUsed', pattern: '^\\s*tail\\b' },
              { label: 'Die letzte Zeile wurde angezeigt', type: 'outputContains', text: '08:32 Neustart' },
              { label: 'Die Warnung wurde angezeigt', type: 'outputContains', text: '08:30 Warnung' },
            ],
            solution: ['tail -n 3 server.log'],
            hints: ['Das Gegenstück zu `head` ist `tail`.', '`tail -n 3 server.log`'],
            explanation: 'Neue Einträge landen am Ende einer Logdatei. Deshalb ist `tail` der wichtigste Befehl bei der Fehlersuche.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-ansehen-4',
            kind: 'terminal',
            title: 'Wie viele Wörter?',
            prompt: 'Zähle mit `wc`, wie viele **Wörter** in `gedicht.txt` stehen.',
            setup: { files: { 'gedicht.txt': 'Die Shell ist klein\ndoch sie kann viel\nwer tippt der gewinnt\n' } },
            checks: [
              { label: '`wc -w` benutzt', type: 'commandUsed', pattern: '^\\s*wc\\s+(-\\w*w|--words)' },
              { label: 'Richtige Wortzahl ausgegeben', type: 'outputContains', text: '12' },
            ],
            solution: ['wc -w gedicht.txt'],
            hints: ['`-w` steht für *words*.'],
            explanation: '`wc -w` zählt alles, was durch Leerraum getrennt ist: 4 + 4 + 4 = 12 Wörter.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u01-l6',
      title: 'Hilfe finden',
      blocks: [
        {
          type: 'cards',
          columns: 2,
          items: [
            { icon: '❓', title: 'befehl --help', md: 'Fast jedes Programm zeigt mit `--help` eine Kurzhilfe: alle Optionen auf einen Blick.' },
            { icon: '📖', title: 'man befehl', md: 'Das ausführliche Handbuch. Im Labor nicht verfügbar – auf echten Systemen sehr nützlich.' },
            { icon: '🧩', title: 'help befehl', md: 'Hilfe zu Befehlen, die in Bash eingebaut sind (*Builtins*), z. B. `help cd`.' },
            { icon: '🔎', title: 'type befehl', md: 'Verrät, was ein Name ist: Builtin, Programm-Datei oder Alias.' },
          ],
        },
        {
          type: 'terminalDemo',
          title: 'Was ist was?',
          illustrative: true,
          steps: [
            { cmd: 'type cd', out: 'cd is a shell builtin' },
            { cmd: 'type ls', out: 'ls is /usr/bin/ls' },
            { cmd: 'head --help', out: 'Usage: head [OPTION]... [FILE]...\nPrint the first 10 lines of each FILE to standard output.\n…' },
          ],
        },
        {
          type: 'table',
          head: ['Taste', 'Wirkung'],
          rows: [
            ['`Tab`', 'Vervollständigt Befehle und Pfade. Zweimal `Tab` zeigt alle Möglichkeiten.'],
            ['`↑` / `↓`', 'Blättert durch frühere Befehle (den **Verlauf**).'],
            ['`Strg+R`', 'Sucht rückwärts im Verlauf.'],
            ['`Strg+C`', 'Bricht den laufenden Befehl ab.'],
            ['`Strg+L`', 'Leert den Bildschirm (wie `clear`).'],
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Tab ist dein bester Freund',
          md: 'Tippe `cd pro` und drücke `Tab` – die Shell ergänzt `projekte/`. Das spart Zeit und verhindert Tippfehler in Pfaden.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-hilfe-1',
            kind: 'match',
            title: 'Tastenkürzel',
            prompt: 'Ordne jedem Kürzel seine Wirkung zu.',
            pairs: [
              { left: 'Tab', right: 'Namen vervollständigen' },
              { left: '↑', right: 'Vorherigen Befehl holen' },
              { left: 'Strg+R', right: 'Im Verlauf suchen' },
              { left: 'Strg+C', right: 'Laufenden Befehl abbrechen' },
            ],
            hints: ['C wie *cancel*, R wie *reverse search*.'],
            explanation: 'Diese vier Kürzel sparen dir täglich viel Tipparbeit. `Strg+C` ist außerdem der Notausgang, wenn ein Befehl hängt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-hilfe-2',
            kind: 'quiz',
            title: 'Optionen nachschlagen',
            prompt: 'Du weißt nicht mehr, mit welcher Option `wc` nur Zeilen zählt. Was hilft dir am schnellsten direkt im Terminal?',
            options: ['`wc --help`', '`help wc`', '`wc -?`', '`type wc`'],
            answer: 0,
            hints: ['`help` gilt nur für Bash-Builtins – `wc` ist ein eigenes Programm.'],
            explanation: '`--help` zeigt die Optionen eines Programms. `help` kennt nur Builtins wie `cd`, und `type` sagt dir nur, *was* `wc` ist.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-hilfe-3',
            kind: 'terminal',
            title: 'Builtin oder Programm?',
            prompt: 'Finde mit `type` heraus, ob `echo` in die Shell eingebaut ist.',
            checks: [
              { label: '`type echo` ausgeführt', type: 'commandUsed', pattern: '^\\s*type\\s+echo\\b' },
              { label: 'Antwort: ein Builtin', type: 'outputContains', text: 'builtin' },
            ],
            solution: ['type echo'],
            hints: ['`type` gefolgt vom Namen des Befehls.'],
            explanation: '`echo` ist ein Builtin: Die Shell erledigt es selbst, ohne ein Programm zu starten. Hilfe dazu gibt es deshalb mit `help echo`.',
          },
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────
    {
      id: 'u01-l7',
      title: 'Praxis',
      blocks: [
        {
          type: 'flow',
          steps: [
            { icon: '📍', title: 'Orientieren', text: '`pwd`, `ls`' },
            { icon: '🏗️', title: 'Anlegen', text: '`mkdir -p`, `touch`' },
            { icon: '📦', title: 'Ordnen', text: '`cp`, `mv`' },
            { icon: '🧹', title: 'Aufräumen', text: '`rm`, `rm -r`' },
            { icon: '🔍', title: 'Prüfen', text: '`ls`, `cat`, `wc`' },
          ],
        },
        {
          type: 'text',
          md: 'Jetzt kombinierst du alles. Jede Aufgabe braucht mehrere Befehle – lass dir zwischendurch mit `ls` zeigen, wo du stehst.',
        },
        {
          type: 'fsTree',
          title: 'Ziel der ersten Aufgabe',
          root: {
            name: 'downloads',
            children: [
              { name: 'bilder', children: [{ name: 'katze.jpg' }, { name: 'urlaub.jpg' }] },
              { name: 'dokumente', children: [{ name: 'rechnung.pdf' }, { name: 'vertrag.pdf' }] },
            ],
            note: 'setup.tmp ist gelöscht',
          },
          highlight: ['downloads/bilder', 'downloads/dokumente'],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-praxis-1',
            kind: 'terminal',
            title: 'Downloads sortieren',
            prompt: 'Im Ordner `downloads` liegt ein Durcheinander. Sortiere so:\n\n- alle `.jpg`-Dateien nach `downloads/bilder/`\n- alle `.pdf`-Dateien nach `downloads/dokumente/`\n- `setup.tmp` löschen',
            setup: {
              files: {
                'downloads/urlaub.jpg': 'JPG\n',
                'downloads/katze.jpg': 'JPG\n',
                'downloads/rechnung.pdf': 'PDF\n',
                'downloads/vertrag.pdf': 'PDF\n',
                'downloads/setup.tmp': 'temp\n',
              },
            },
            checks: [
              { label: '`bilder/urlaub.jpg`', type: 'exists', path: 'downloads/bilder/urlaub.jpg', kind: 'file' },
              { label: '`bilder/katze.jpg`', type: 'exists', path: 'downloads/bilder/katze.jpg', kind: 'file' },
              { label: '`dokumente/rechnung.pdf`', type: 'exists', path: 'downloads/dokumente/rechnung.pdf', kind: 'file' },
              { label: '`dokumente/vertrag.pdf`', type: 'exists', path: 'downloads/dokumente/vertrag.pdf', kind: 'file' },
              { label: '`urlaub.jpg` liegt nicht mehr direkt in `downloads`', type: 'notExists', path: 'downloads/urlaub.jpg' },
              { label: '`katze.jpg` liegt nicht mehr direkt in `downloads`', type: 'notExists', path: 'downloads/katze.jpg' },
              { label: '`rechnung.pdf` liegt nicht mehr direkt in `downloads`', type: 'notExists', path: 'downloads/rechnung.pdf' },
              { label: '`vertrag.pdf` liegt nicht mehr direkt in `downloads`', type: 'notExists', path: 'downloads/vertrag.pdf' },
              { label: '`setup.tmp` gelöscht', type: 'notExists', path: 'downloads/setup.tmp' },
            ],
            solution: [
              'cd downloads',
              'mkdir bilder dokumente',
              'mv urlaub.jpg katze.jpg bilder/',
              'mv rechnung.pdf vertrag.pdf dokumente/',
              'rm setup.tmp',
            ],
            hints: [
              'Wechsle zuerst nach `downloads`, dann werden die Pfade kurz.',
              '`mv` kann mehrere Dateien auf einmal in einen Ordner verschieben – der Ordner ist das letzte Argument.',
              '`mkdir bilder dokumente`, `mv *.jpg bilder/`, `mv *.pdf dokumente/`, `rm setup.tmp`',
            ],
            explanation: 'Gibst du `mv` mehrere Quellen, muss das letzte Argument ein Ordner sein. Mit Mustern wie `*.jpg` geht es noch kürzer.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-praxis-2',
            kind: 'terminal',
            title: 'Webseiten-Gerüst',
            prompt: 'Baue diese Struktur in deinem Home-Verzeichnis:\n\n- `webseite/index.html`\n- `webseite/css/style.css`\n- `webseite/js/app.js`\n- `webseite/bilder/` (leerer Ordner)\n\nKopiere anschließend die Vorlage `vorlage.html` über `webseite/index.html`.',
            setup: { files: { 'vorlage.html': '<!doctype html>\n<h1>Willkommen</h1>\n' } },
            checks: [
              { label: '`webseite/css/style.css`', type: 'exists', path: 'webseite/css/style.css', kind: 'file' },
              { label: '`webseite/js/app.js`', type: 'exists', path: 'webseite/js/app.js', kind: 'file' },
              { label: '`webseite/bilder/` ist ein Ordner', type: 'exists', path: 'webseite/bilder', kind: 'dir' },
              { label: '`index.html` enthält die Vorlage', type: 'fileContains', path: 'webseite/index.html', text: '<h1>Willkommen</h1>' },
              { label: 'Vorlage ist noch da', type: 'exists', path: 'vorlage.html', kind: 'file' },
            ],
            solution: [
              'mkdir -p webseite/css webseite/js webseite/bilder',
              'touch webseite/css/style.css webseite/js/app.js',
              'cp vorlage.html webseite/index.html',
            ],
            hints: [
              'Ein einziges `mkdir -p` kann alle drei Unterordner anlegen.',
              'Die Vorlage kopierst du mit `cp` – dabei darf das Ziel einen neuen Namen haben.',
              '`mkdir -p webseite/css webseite/js webseite/bilder`, `touch webseite/css/style.css webseite/js/app.js`, `cp vorlage.html webseite/index.html`',
            ],
            explanation: '`cp` legt `index.html` direkt mit dem Inhalt der Vorlage an – ein vorheriges `touch` ist dafür nicht nötig.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u01-praxis-3',
            kind: 'terminal',
            title: 'Logdetektiv',
            prompt: 'Untersuche `logs/app.log`:\n\n1. Zähle die Zeilen mit `wc -l`.\n2. Zeige die letzten 2 Zeilen.\n3. Kopiere die Datei als `logs/app.log.bak`, bevor du etwas änderst.',
            setup: {
              files: {
                'logs/app.log':
                  'INFO Start\nINFO Benutzer angemeldet\nWARN Langsame Antwort\nINFO Datei gespeichert\nERROR Platte voll\nINFO Stopp\n',
              },
            },
            checks: [
              { label: 'Zeilen mit `wc -l` gezählt', type: 'commandUsed', pattern: '^\\s*wc\\s+-l\\b' },
              { label: 'Zeilenzahl 6 ausgegeben', type: 'outputContains', text: '6 ' },
              { label: 'Letzte Zeilen angezeigt', type: 'outputContains', text: 'ERROR Platte voll' },
              { label: 'Sicherung `logs/app.log.bak` angelegt', type: 'fileContains', path: 'logs/app.log.bak', text: 'INFO Stopp' },
            ],
            solution: ['wc -l logs/app.log', 'tail -n 2 logs/app.log', 'cp logs/app.log logs/app.log.bak'],
            hints: ['`wc -l logs/app.log` zeigt Zahl und Dateinamen.', '`tail -n 2 logs/app.log`, dann `cp logs/app.log logs/app.log.bak`.'],
            explanation: 'Erst lesen, dann sichern, dann ändern: So gehst du mit wichtigen Dateien um. Eine `.bak`-Kopie ist schnell gemacht und kann dir viel Ärger ersparen.',
          },
        },
      ],
    },
  ],
};
