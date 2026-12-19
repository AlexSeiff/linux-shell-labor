import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u06',
  number: 6,
  title: 'Funktionen & Skriptaufbau',
  subtitle: 'Code bündeln, Werte zurückgeben, Arrays nutzen und Skripte robust aufbauen',
  icon: '🧩',
  color: 'pink',
  minutes: 75,
  lessons: [
    // ------------------------------------------------------------------
    {
      id: 'u06-l1',
      title: 'Funktionen definieren und aufrufen',
      blocks: [
        {
          type: 'diagram',
          name: 'function-call',
          caption: 'Ein Aufruf springt in die Funktion, übergibt Argumente als $1, $2 … und kehrt danach zurück.',
        },
        {
          type: 'text',
          md: 'Eine **Funktion** ist ein benannter Block von Befehlen. Du definierst ihn einmal und rufst ihn beliebig oft auf – wie einen eigenen kleinen Befehl. Das spart Wiederholungen und gibt deinem Skript eine Struktur.',
        },
        {
          type: 'anatomy',
          title: 'Aufbau einer Funktion',
          lines: true,
          parts: [
            { label: 'Name', color: 'pink', code: 'begruessen() {', note: 'Name, leere Klammern, geschweifte Klammer auf. Die Klammern bleiben immer leer.' },
            { label: 'Körper', color: 'blue', code: '  echo "Hallo, $1!"', note: '`$1` ist hier das erste Argument **der Funktion**.' },
            { label: 'Ende', color: 'purple', code: '}', note: 'Schließt die Definition.' },
            { label: 'Aufruf', color: 'green', code: 'begruessen Anna', note: 'Wie ein normaler Befehl: Name, dann Argumente.' },
          ],
        },
        {
          type: 'trace',
          title: 'Definieren heißt noch nicht ausführen',
          code: `begruessen() {
  echo "Hallo, $1!"
}
echo "Start"
begruessen Anna
begruessen Ben`,
          steps: [
            { line: 1, note: 'Die Shell merkt sich die Funktion. Noch wird nichts ausgegeben.' },
            { line: 4, note: 'Erster echter Befehl.', out: 'Start' },
            { line: 5, note: 'Aufruf: Sprung in die Funktion mit `$1` = Anna.', vars: { '$1': 'Anna' }, out: 'Start' },
            { line: 2, note: 'Körper läuft, danach zurück hinter den Aufruf.', vars: { '$1': 'Anna' }, out: 'Start\nHallo, Anna!' },
            { line: 6, note: 'Zweiter Aufruf mit `$1` = Ben.', vars: { '$1': 'Ben' }, out: 'Start\nHallo, Anna!' },
            { line: 2, note: 'Körper läuft erneut.', vars: { '$1': 'Ben' }, out: 'Start\nHallo, Anna!\nHallo, Ben!' },
          ],
        },
        {
          type: 'compare',
          items: [
            { label: 'Üblich', code: 'sichern() {\n  cp "$1" "$1.bak"\n}', tone: 'ok', md: 'Funktioniert auch in anderen Shells wie `sh`.' },
            { label: 'Bash-Schreibweise', code: 'function sichern {\n  cp "$1" "$1.bak"\n}', tone: 'neutral', md: 'Gleiche Wirkung, nur in Bash. Wähle eine Form und bleib dabei.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Erst definieren, dann aufrufen',
          md: 'Die Shell liest ein Skript von oben nach unten. Rufst du eine Funktion auf, bevor ihre Definition gelesen wurde, meldet sie `command not found`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-fn-1',
            kind: 'predict',
            title: 'Zu früh aufgerufen',
            prompt: 'Was erscheint auf der Standardausgabe (stdout)? Fehlermeldungen landen auf stderr und zählen hier nicht.',
            code: `sag_hallo
sag_hallo() {
  echo "Hallo"
}
sag_hallo`,
            options: ['Hallo', 'Hallo\nHallo', '(keine Ausgabe)'],
            expected: 'Hallo',
            hints: ['Was weiß die Shell in Zeile 1 über `sag_hallo`?'],
            explanation:
              'In Zeile 1 kennt die Shell die Funktion noch nicht → Fehlermeldung „command not found“ auf stderr. Das Skript läuft trotzdem weiter. Nach der Definition klappt der zweite Aufruf.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-fn-2',
            kind: 'order',
            title: 'Funktion zusammensetzen',
            prompt: 'Bringe die Zeilen in die richtige Reihenfolge: Eine Funktion `trennlinie` gibt eine Linie aus und wird danach zweimal aufgerufen.',
            lines: ['trennlinie() {', '  echo "----------"', '}', 'trennlinie', 'trennlinie'],
            hints: ['Definition zuerst, Aufrufe danach.'],
            explanation: 'Die Definition besteht aus Kopf, Körper und `}`. Erst danach dürfen die Aufrufe kommen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-fn-3',
            kind: 'terminal',
            title: 'Eine Funktion im Terminal',
            prompt:
              'Definiere direkt im Terminal eine Funktion `wo`, die `Ordner: ` gefolgt vom aktuellen Verzeichnis ausgibt (nutze `$(pwd)`). Rufe sie danach auf.',
            hints: ['Einzeilig geht es mit `;` vor der schließenden Klammer: `name() { befehl; }`', '`wo() { echo "Ordner: $(pwd)"; }` und dann `wo`'],
            checks: [
              { label: 'Funktion wo definiert', type: 'commandUsed', pattern: '\\bwo\\s*\\(\\)' },
              { label: 'Ausgabe „Ordner: /…“', type: 'outputContains', text: 'Ordner: /' },
            ],
            solution: ['wo() { echo "Ordner: $(pwd)"; }', 'wo'],
            explanation:
              'In einer Zeile braucht der letzte Befehl vor `}` ein `;` und nach `{` ein Leerzeichen. Die Funktion lebt, bis du das Terminal schließt – in Skripten oder in `~/.bashrc` bleibt sie dauerhaft.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u06-l2',
      title: 'Argumente und lokale Variablen',
      blocks: [
        {
          type: 'table',
          head: ['In der Funktion', 'bedeutet'],
          rows: [
            ['`$1`, `$2`, …', 'die Argumente **des Funktionsaufrufs**'],
            ['`$#`', 'Anzahl der Argumente des Aufrufs'],
            ['`"$@"`', 'alle Argumente des Aufrufs'],
            ['`$0`', 'weiterhin der Name des Skripts'],
          ],
        },
        {
          type: 'text',
          md: 'Jede Funktion bekommt ihre eigenen Positionsparameter. Die Argumente des Skripts sind darin nicht sichtbar – willst du sie verwenden, gib sie weiter: `meine_funktion "$@"`.',
        },
        {
          type: 'trace',
          title: 'local schützt Variablen',
          code: `name="global"
aendern() {
  local name="lokal"
  zaehler=5
  echo "innen: $name"
}
aendern
echo "außen: $name, zaehler: $zaehler"`,
          steps: [
            { line: 1, note: 'Globale Variable.', vars: { name: 'global' } },
            { line: 7, note: 'Aufruf der Funktion.', vars: { name: 'global' } },
            { line: 3, note: '`local` legt eine eigene Variable `name` nur für diese Funktion an. Die globale wird verdeckt, nicht überschrieben.', vars: { 'name (lokal)': 'lokal', name: 'global' } },
            { line: 4, note: 'Ohne `local` ist `zaehler` global – auch nach der Funktion sichtbar.', vars: { 'name (lokal)': 'lokal', name: 'global', zaehler: '5' } },
            { line: 5, note: 'Innen gilt die lokale Variable.', vars: { 'name (lokal)': 'lokal', name: 'global', zaehler: '5' }, out: 'innen: lokal' },
            { line: 8, note: 'Die lokale Variable ist verschwunden, die globale unverändert. `zaehler` lebt weiter.', vars: { name: 'global', zaehler: '5' }, out: 'innen: lokal\naußen: global, zaehler: 5' },
          ],
        },
        {
          type: 'compare',
          items: [
            {
              label: 'Ohne local',
              code: 'i=99\nzaehle() {\n  for i in 1 2 3; do :; done\n}\nzaehle\necho "$i"   # 3 – überschrieben!',
              tone: 'err',
              md: 'Die Funktion verändert unbemerkt eine Variable des Hauptprogramms. (`:` ist ein Befehl, der nichts tut – ein Platzhalter für den Körper.)',
            },
            {
              label: 'Mit local',
              code: 'i=99\nzaehle() {\n  local i\n  for i in 1 2 3; do :; done\n}\nzaehle\necho "$i"   # 99',
              tone: 'ok',
              md: 'Jede Variable, die nur in der Funktion gebraucht wird, bekommt `local`.',
            },
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-local-1',
            kind: 'predict',
            title: 'Lokal oder global?',
            prompt: 'Was gibt das Skript aus?',
            code: `x=1
f() {
  local x=2
  y=3
  echo "f: $x $y"
}
f
echo "main: $x $y"`,
            expected: 'f: 2 3\nmain: 1 3',
            hints: ['Nur `x` ist in der Funktion `local`.'],
            explanation: 'Das lokale `x` verschwindet nach der Funktion, das globale bleibt 1. `y` wurde ohne `local` gesetzt und ist deshalb auch außen 3.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-local-2',
            kind: 'predict',
            title: 'Wessen $1?',
            prompt: 'Das Skript wird mit `bash skript.sh A B` aufgerufen. Was gibt es aus?',
            args: ['A', 'B'],
            code: `zeige() {
  echo "$# Argument(e), erstes: $1"
}
echo "Skript: $1"
zeige X Y Z
zeige "$2"`,
            expected: 'Skript: A\n3 Argument(e), erstes: X\n1 Argument(e), erstes: B',
            hints: ['In der Funktion zählen nur die Argumente des Aufrufs.'],
            explanation: 'Außen ist `$1` das Skript-Argument A. Der erste Aufruf übergibt drei eigene Argumente. Beim zweiten wird das Skript-Argument `$2` (B) als einziges Argument weitergegeben.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-local-3',
            kind: 'script',
            title: 'Rechteck-Funktion',
            fileName: 'rechteck.sh',
            prompt:
              'Schreibe in `rechteck.sh` eine Funktion `flaeche`, die Breite und Höhe als Argumente bekommt und `<breite> x <hoehe> = <fläche>` ausgibt. Benutze in der Funktion `local`-Variablen. Rufe sie am Ende mit den beiden Skript-Argumenten auf.',
            starter: `#!/bin/bash
flaeche() {
  echo "TODO"
}

flaeche "$1" "$2"
`,
            solution: `#!/bin/bash
flaeche() {
  local breite=$1
  local hoehe=$2
  echo "$breite x $hoehe = $(( breite * hoehe ))"
}

flaeche "$1" "$2"
`,
            tests: [
              { name: '3 x 4', args: ['3', '4'], expectStdout: '3 x 4 = 12', expectExit: 0 },
              { name: '7 x 10', args: ['7', '10'], expectStdout: '7 x 10 = 70', expectExit: 0 },
            ],
            requires: [
              { pattern: 'flaeche\\s*\\(\\)', message: 'Definiere eine Funktion flaeche().' },
              { pattern: '\\blocal\\b', message: 'Verwende local.' },
            ],
            hints: ['`local breite=$1` und `local hoehe=$2`', 'Rechnen mit `$(( breite * hoehe ))`.'],
            explanation: 'Mit `local` und sprechenden Namen statt `$1` und `$2` wird die Funktion lesbar, und keine Variable „leckt“ ins Hauptprogramm.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u06-l3',
      title: 'Ergebnisse zurückgeben',
      blocks: [
        {
          type: 'compare',
          items: [
            {
              label: 'return – Status',
              code: 'ist_gross() {\n  (( $1 > 10 ))\n}\nif ist_gross 42; then …',
              tone: 'info',
              md: 'Für **Ja/Nein**: Exit-Code 0–255. Ideal für `if`, `&&`, `||`. Ohne `return` zählt der Code des letzten Befehls.',
            },
            {
              label: 'echo + $( ) – Daten',
              code: 'verdoppeln() {\n  echo $(( $1 * 2 ))\n}\nwert=$(verdoppeln 7)',
              tone: 'ok',
              md: 'Für **Werte** (Zahlen, Text): Die Funktion gibt aus, der Aufrufer fängt die Ausgabe mit `$( )` ein.',
            },
          ],
        },
        {
          type: 'trace',
          title: 'Beides zusammen',
          code: `verdoppeln() {
  echo $(( $1 * 2 ))
}
ist_gross() {
  (( $1 > 10 ))
}
wert=$(verdoppeln 7)
if ist_gross "$wert"; then
  echo "$wert ist groß"
fi`,
          steps: [
            { line: 7, note: '`$( )` startet `verdoppeln 7` und fängt die Ausgabe „14“ ein, statt sie anzuzeigen.', vars: { wert: '14' } },
            { line: 8, note: '`ist_gross 14`: `(( 14 > 10 ))` ist wahr → Exit-Code 0 → if-Zweig.', vars: { wert: '14' } },
            { line: 9, note: 'Ausgabe.', vars: { wert: '14' }, out: '14 ist groß' },
          ],
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'return ist kein Rückgabewert für Daten',
          md: '`return` kennt nur Zahlen von 0 bis 255 – `return 300` ergibt 44 (300 − 256), `return "Text"` ist ein Fehler. Und: `exit` in einer Funktion beendet **das ganze Skript**, `return` nur die Funktion.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-ret-1',
            kind: 'predict',
            title: 'Statuscodes',
            prompt: 'Was gibt das Skript aus?',
            code: `pruefe() {
  [[ $1 == geheim ]] && return 0
  return 3
}
pruefe offen
echo "Code: $?"
pruefe geheim
echo "Code: $?"`,
            expected: 'Code: 3\nCode: 0',
            hints: ['`return` beendet die Funktion sofort mit dem angegebenen Code.'],
            explanation: 'Bei „offen“ ist der Test falsch, also läuft `return 3`. Bei „geheim“ ist er wahr und `return 0` beendet die Funktion, bevor `return 3` drankommt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-ret-2',
            kind: 'quiz',
            title: 'Text zurückgeben',
            prompt: 'Eine Funktion `dateiname_ohne_endung` soll einen Text liefern. Wie bekommst du ihn in die Variable `name`?',
            options: [
              'In der Funktion `echo "$ergebnis"`, beim Aufruf `name=$(dateiname_ohne_endung bericht.txt)`',
              'In der Funktion `return "$ergebnis"`, danach `name=$?`',
              'In der Funktion `exit "$ergebnis"`, danach `name=$?`',
              'Beim Aufruf `name=dateiname_ohne_endung bericht.txt`',
            ],
            answer: 0,
            hints: ['`return` und `exit` kennen nur Zahlen.'],
            explanation:
              'Texte gibt eine Funktion über ihre Ausgabe zurück, `$( )` fängt sie ein. `return` liefert nur einen Statuscode, `exit` würde sogar das Skript beenden. Die letzte Variante ruft die Funktion gar nicht auf: Sie setzt `name` auf den Text „dateiname_ohne_endung“ – und das nur für den Befehl `bericht.txt`, den es nicht gibt.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-ret-3',
            kind: 'bug',
            title: 'Summe per return',
            prompt: '`bash summe.sh` gibt `Summe: 44` statt `Summe: 300` aus. Welche Zeile ist der eigentliche Fehler?',
            code: `#!/bin/bash
summe() {
  local ergebnis=$(( $1 + $2 ))
  return "$ergebnis"
}
summe 200 100
echo "Summe: $?"`,
            bugLines: [4],
            hints: ['Welche Werte kann ein Exit-Code annehmen?'],
            explanation:
              '`return` ist für Statuscodes von 0 bis 255 gedacht, 300 wird zu 44. Richtig: `echo "$ergebnis"` in der Funktion und beim Aufruf `echo "Summe: $(summe 200 100)"`.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-ret-4',
            kind: 'script',
            title: 'Gerade-Test als Funktion',
            fileName: 'paritaet.sh',
            prompt:
              'Schreibe in `paritaet.sh` eine Funktion `ist_gerade`, die **nichts ausgibt**, sondern per Exit-Code antwortet (0 = gerade). Das Skript ruft sie für jedes Argument mit `if` auf und gibt `<zahl>: gerade` oder `<zahl>: ungerade` aus.',
            starter: `#!/bin/bash
ist_gerade() {
  echo "gerade"
}

for zahl in "$@"; do
  echo "$zahl: $(ist_gerade "$zahl")"
done
`,
            solution: `#!/bin/bash
ist_gerade() {
  (( $1 % 2 == 0 ))
}

for zahl in "$@"; do
  if ist_gerade "$zahl"; then
    echo "$zahl: gerade"
  else
    echo "$zahl: ungerade"
  fi
done
`,
            tests: [
              { name: '4 7 10', args: ['4', '7', '10'], expectStdout: '4: gerade\n7: ungerade\n10: gerade', expectExit: 0 },
              { name: '1', args: ['1'], expectStdout: '1: ungerade', expectExit: 0 },
            ],
            requires: [
              { pattern: 'ist_gerade\\s*\\(\\)', message: 'Definiere die Funktion ist_gerade().' },
              { pattern: 'if\\s+!?\\s*ist_gerade', message: 'Werte ist_gerade direkt mit if aus.' },
            ],
            hints: [
              'Der letzte Befehl einer Funktion bestimmt ihren Exit-Code. `(( $1 % 2 == 0 ))` reicht.',
              'Aufruf: `if ist_gerade "$zahl"; then … else … fi`',
            ],
            explanation:
              'Ja/Nein-Funktionen antworten über ihren Exit-Code – genau wie `grep -q` oder `[[ ]]`. Dadurch liest sich `if ist_gerade "$zahl"` fast wie ein Satz.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u06-l4',
      title: 'Arrays',
      blocks: [
        {
          type: 'table',
          head: ['Index', '0', '1', '2'],
          rows: [['`farben`', 'rot', 'grün', 'hell blau']],
        },
        {
          type: 'text',
          md: 'Ein **Array** ist eine Variable mit mehreren nummerierten Fächern. Die Zählung beginnt bei **0**. So hältst du Listen zusammen, auch wenn einzelne Einträge Leerzeichen enthalten.',
        },
        {
          type: 'table',
          head: ['Schreibweise', 'Bedeutung', 'Ergebnis für obiges Array'],
          rows: [
            ['`farben=(rot grün "hell blau")`', 'Array anlegen', '–'],
            ['`"${farben[0]}"`', 'ein Element', 'rot'],
            ['`"${farben[@]}"`', 'alle Elemente, jedes einzeln', 'rot · grün · hell blau'],
            ['`${#farben[@]}`', 'Anzahl der Elemente', '3'],
            ['`${!farben[@]}`', 'alle Indizes', '0 1 2'],
            ['`farben+=(gelb)`', 'hinten anhängen', '4 Elemente'],
            ['`farben[1]=lila`', 'Element ersetzen', 'rot · lila · hell blau'],
          ],
        },
        {
          type: 'trace',
          title: 'Ein Array durchlaufen',
          code: `farben=(rot grün "hell blau")
farben+=(gelb)
echo "Anzahl: \${#farben[@]}"
for f in "\${farben[@]}"; do
  echo "- $f"
done`,
          steps: [
            { line: 1, note: 'Drei Elemente; die Anführungszeichen halten „hell blau“ zusammen.', vars: { 'farben[0]': 'rot', 'farben[1]': 'grün', 'farben[2]': 'hell blau' } },
            { line: 2, note: 'Ein viertes Element hinten anhängen.', vars: { 'farben[0]': 'rot', 'farben[1]': 'grün', 'farben[2]': 'hell blau', 'farben[3]': 'gelb' } },
            { line: 3, note: 'Anzahl ausgeben.', vars: { '${#farben[@]}': '4' }, out: 'Anzahl: 4' },
            { line: 5, note: 'Erster Durchlauf.', vars: { '${#farben[@]}': '4', f: 'rot' }, out: 'Anzahl: 4\n- rot' },
            { line: 5, note: 'Zweiter Durchlauf.', vars: { '${#farben[@]}': '4', f: 'grün' }, out: 'Anzahl: 4\n- rot\n- grün' },
            { line: 5, note: 'Dritter Durchlauf – ein Element, obwohl mit Leerzeichen.', vars: { '${#farben[@]}': '4', f: 'hell blau' }, out: 'Anzahl: 4\n- rot\n- grün\n- hell blau' },
            { line: 5, note: 'Vierter Durchlauf.', vars: { '${#farben[@]}': '4', f: 'gelb' }, out: 'Anzahl: 4\n- rot\n- grün\n- hell blau\n- gelb' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Ohne Anführungszeichen und Klammern geht es schief',
          md: '`${farben[@]}` ohne Anführungszeichen zerlegt „hell blau“ wieder in zwei Wörter. Und `$farben` ohne `[…]` liefert nur das **erste** Element. Merke: immer `"${name[@]}"`.',
        },
        {
          type: 'playground',
          title: 'Arrays ausprobieren',
          suggestions: [
            'farben=(rot grün "hell blau")',
            'echo "${farben[2]}"',
            'echo "${#farben[@]}"',
            'for f in "${farben[@]}"; do echo "[$f]"; done',
            'for f in ${farben[@]}; do echo "[$f]"; done',
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-arr-1',
            kind: 'predict',
            title: 'Index und Anzahl',
            prompt: 'Was gibt das Skript aus?',
            code: `tiere=(Hund Katze "Grüner Leguan")
echo "\${tiere[1]}"
echo "\${#tiere[@]}"
tiere+=(Maus)
echo "\${tiere[3]} \${#tiere[@]}"
echo "$tiere"`,
            expected: 'Katze\n3\nMaus 4\nHund',
            hints: ['Die Zählung beginnt bei 0.', '`$tiere` ohne Index ist dasselbe wie `${tiere[0]}`.'],
            explanation:
              'Index 1 ist das zweite Element. „Grüner Leguan“ zählt als ein Element, also 3. Nach dem Anhängen steht „Maus“ auf Index 3 und es sind 4 Elemente. `$tiere` liefert nur das erste.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-arr-2',
            kind: 'fill',
            title: 'Array-Schleife',
            prompt: 'Ergänze: Lege das Array an, hänge `Igel` an und gib dann jedes Element in einer eigenen Zeile aus.',
            code: `tiere{{=}}(Hund Katze Maus)
tiere{{+=}}(Igel)
for t in "\${tiere[{{@}}]}"; do
  echo "$t"
done`,
            hints: ['Anhängen geht mit einem Operator aus zwei Zeichen.', 'Für „alle Elemente einzeln“ steht im Index ein bestimmtes Sonderzeichen.'],
            explanation: '`=` legt das Array an, `+=` hängt an. `"${tiere[@]}"` liefert jedes Element als eigenes Wort – mit `*` statt `@` wäre es in Anführungszeichen ein einziger Text.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-arr-3',
            kind: 'terminal',
            title: 'Dateien aus einem Array',
            prompt: 'Lege im Terminal ein Array `dateien` mit den Einträgen `a.txt`, `b.txt` und `c.txt` an. Erzeuge dann alle drei Dateien mit **einem** `touch`-Befehl, der das Array verwendet.',
            hints: ['`dateien=(a.txt b.txt c.txt)`', '`touch "${dateien[@]}"`'],
            checks: [
              { label: 'a.txt existiert', type: 'exists', path: 'a.txt', kind: 'file' },
              { label: 'b.txt existiert', type: 'exists', path: 'b.txt', kind: 'file' },
              { label: 'c.txt existiert', type: 'exists', path: 'c.txt', kind: 'file' },
              { label: 'touch mit "${dateien[@]}"', type: 'commandUsed', pattern: 'touch\\s+"?\\$\\{dateien\\[@\\]\\}' },
            ],
            solution: ['dateien=(a.txt b.txt c.txt)', 'touch "${dateien[@]}"'],
            explanation: '`"${dateien[@]}"` setzt jedes Element als eigenes Argument ein – so bekommt `touch` drei Dateinamen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-arr-4',
            kind: 'script',
            title: 'Rückwärts',
            fileName: 'rueckwaerts.sh',
            prompt:
              'Schreibe `rueckwaerts.sh`: Es liest alle Zeilen von der Standardeingabe in ein Array und gibt sie danach in umgekehrter Reihenfolge aus. Zum Schluss folgt `<anzahl> Zeilen`.',
            starter: `#!/bin/bash
zeilen=()
while IFS= read -r z; do
  echo "$z"
done
`,
            solution: `#!/bin/bash
zeilen=()
while IFS= read -r z; do
  zeilen+=("$z")
done

for (( i=\${#zeilen[@]}-1; i>=0; i-- )); do
  echo "\${zeilen[i]}"
done
echo "\${#zeilen[@]} Zeilen"
`,
            tests: [
              { name: 'drei Zeilen', stdin: 'eins\nzwei\ndrei\n', expectStdout: 'drei\nzwei\neins\n3 Zeilen', expectExit: 0 },
              { name: 'mit Leerzeichen', stdin: 'guten Morgen\ngute Nacht\n', expectStdout: 'gute Nacht\nguten Morgen\n2 Zeilen', expectExit: 0 },
            ],
            requires: [{ pattern: '\\+=\\(', message: 'Hänge die Zeilen mit +=( ) an ein Array an.' }],
            hints: [
              'Im Körper der Leseschleife: `zeilen+=("$z")`.',
              'Rückwärts zählen: `for (( i=${#zeilen[@]}-1; i>=0; i-- ))` und `echo "${zeilen[i]}"`.',
            ],
            explanation:
              'Ein Array merkt sich alle Zeilen, bis die Eingabe zu Ende ist – erst dann kann man rückwärts ausgeben. Der letzte Index ist immer Anzahl − 1. Im Index rechnet Bash automatisch, darum geht `${zeilen[i]}` ohne `$`.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u06-l5',
      title: 'Das Grundgerüst eines robusten Skripts',
      blocks: [
        {
          type: 'anatomy',
          title: 'backup.sh – Aufbau',
          lines: true,
          parts: [
            { label: 'Shebang', color: 'gray', code: '#!/usr/bin/env bash', note: 'Sucht `bash` über `$PATH` – läuft auch, wenn Bash nicht in /bin liegt.' },
            {
              label: 'Kopfkommentar',
              color: 'green',
              code: '#\n# backup.sh – kopiert eine Datei mit Datum in einen Ordner\n# Aufruf: backup.sh DATEI ZIELORDNER',
              note: 'Was tut das Skript, wie ruft man es auf? Das Erste, was andere lesen.',
            },
            { label: 'Sicherheitsnetz', color: 'red', code: 'set -euo pipefail', note: 'Bei Fehlern abbrechen statt blind weitermachen. Details unten.' },
            { label: 'Konstanten', color: 'orange', code: 'readonly HEUTE="$(date +%F)"', note: 'Feste Werte oben, in GROSSBUCHSTABEN, mit `readonly` gegen Überschreiben geschützt. `date +%F` liefert das heutige Datum, z. B. `2026-12-19`.' },
            {
              label: 'Funktionen',
              color: 'blue',
              code: 'usage() {\n  echo "Aufruf: $0 DATEI ZIELORDNER" >&2\n}\n\nsichern() {\n  local datei=$1 ziel=$2\n  cp "$datei" "$ziel/$HEUTE-$(basename "$datei")"\n}',
              note: 'Jede Aufgabe eine Funktion mit `local`-Variablen. `>&2` schickt die Hilfe auf den Fehlerkanal – mehr dazu in der nächsten Lektion.',
            },
            {
              label: 'main',
              color: 'pink',
              code: 'main() {\n  if (( $# != 2 )); then\n    usage\n    exit 2\n  fi\n  sichern "$1" "$2"\n}',
              note: 'Der Ablauf des Skripts auf einen Blick.',
            },
            { label: 'Start', color: 'purple', code: 'main "$@"', note: 'Letzte Zeile: alle Argumente an `main` weiterreichen. Erst hier läuft etwas.' },
          ],
        },
        {
          type: 'text',
          md: 'Weil `main "$@"` ganz unten steht, sind beim Start alle Funktionen schon definiert – die Reihenfolge der Funktionen ist dann egal. `set -euo pipefail` kombiniert drei Optionen, die du einzeln kennen solltest.',
        },
        { type: 'heading', text: 'set -e: bei Fehler abbrechen' },
        {
          type: 'compare',
          items: [
            { label: 'Ohne set -e', code: 'cd /gibtsnicht\nrm -f *.tmp', tone: 'err', md: '`cd` scheitert, aber `rm` läuft trotzdem – im falschen Ordner!' },
            { label: 'Mit set -e', code: 'set -e\ncd /gibtsnicht\nrm -f *.tmp', tone: 'ok', md: 'Das Skript endet bei `cd` mit dessen Exit-Code. `rm` läuft nie.' },
          ],
        },
        { type: 'heading', text: 'set -u: unbekannte Variablen sind Fehler' },
        {
          type: 'compare',
          items: [
            { label: 'Ohne set -u', code: 'ordner="daten"\nrm -rf "$ordnr"/*', tone: 'err', md: 'Tippfehler: `$ordnr` ist leer → `rm -rf /*` löscht alles, was du löschen darfst. Katastrophe.' },
            { label: 'Mit set -u', code: 'set -u\nordner="daten"\nrm -rf "$ordnr"/*', tone: 'ok', md: '„ordnr: unbound variable“ – Abbruch, bevor etwas passiert. Absichtlich optionale Werte schreibst du als `${1:-}`.' },
          ],
        },
        { type: 'heading', text: 'set -o pipefail: Fehler in Pipes sehen' },
        {
          type: 'text',
          md: 'Zur Erinnerung: In einer **Pipe** `a | b` wird die Ausgabe von `a` zur Eingabe von `b`. Ausführlich kommt das in Einheit 7.',
        },
        {
          type: 'compare',
          items: [
            { label: 'Ohne pipefail', code: 'grep xyz fehlt.txt | sort\necho $?   # 0', tone: 'err', md: 'Eine Pipe meldet nur den Code des **letzten** Befehls. Der Fehler von `grep` geht unter.' },
            { label: 'Mit pipefail', code: 'set -o pipefail\ngrep xyz fehlt.txt | sort\necho $?   # 2', tone: 'ok', md: 'Die Pipe meldet den letzten Code ungleich 0. Zusammen mit `-e` bricht das Skript ab.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Wann set -e nicht greift – und wann zu viel',
          md: `Befehle in \`if\`-Bedingungen, vor \`&&\`/\`||\` oder nach \`!\` lösen keinen Abbruch aus – dort sind Fehlschläge ja erwartet.

Umgekehrt beendet \`(( i++ ))\` bei \`i=0\` das Skript, weil der Ausdruck 0 ergibt. Nimm \`(( i += 1 ))\` oder \`i=$(( i + 1 ))\`. Ein Befehl, der scheitern darf, bekommt \`|| true\`.`,
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-set-1',
            kind: 'predict',
            title: 'set -e in Aktion',
            prompt: 'Was gibt das Skript aus?',
            code: `set -e
echo "A"
false
echo "B"`,
            options: ['A', 'A\nB', 'B', '(keine Ausgabe)'],
            expected: 'A',
            hints: ['`false` liefert Exit-Code 1.'],
            explanation: '`false` scheitert, `set -e` beendet das Skript sofort mit Code 1. „B“ wird nie erreicht.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-set-2',
            kind: 'predict',
            title: 'Wo set -e schweigt',
            prompt: '`daten.txt` enthält nicht das Wort „xyz“. Was gibt das Skript aus?',
            setup: { files: { 'daten.txt': 'abc\ndef\n' } },
            code: `set -e
if grep -q xyz daten.txt; then
  echo "gefunden"
fi
grep -q xyz daten.txt || echo "nicht gefunden"
echo "weiter"
grep -q xyz daten.txt
echo "Ende"`,
            expected: 'nicht gefunden\nweiter',
            hints: ['In `if` und vor `||` sind Fehlschläge erlaubt. Und frei stehend?'],
            explanation:
              'Im `if` und vor `||` bricht `set -e` nicht ab. Das frei stehende `grep -q` in Zeile 7 scheitert aber ohne „Auffangnetz“ – das Skript endet dort, „Ende“ erscheint nicht.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-set-3',
            kind: 'predict',
            title: 'pipefail',
            prompt: '`daten.txt` enthält nicht das Wort „xyz“. Was gibt das Skript aus?',
            setup: { files: { 'daten.txt': 'abc\ndef\n' } },
            code: `grep xyz daten.txt | sort
echo "ohne: $?"
set -o pipefail
grep xyz daten.txt | sort
echo "mit: $?"`,
            expected: 'ohne: 0\nmit: 1',
            hints: ['grep ohne Treffer liefert 1, sort liefert 0.'],
            explanation: 'Ohne pipefail zählt nur `sort` (0). Mit pipefail meldet die Pipe den Fehler von `grep` (1).',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-set-4',
            kind: 'quiz',
            title: 'Der stille Abbruch',
            prompt: 'Was passiert bei diesem Skript?\n\n`set -e`\n`i=0`\n`(( i++ ))`\n`echo "i ist $i"`',
            options: [
              'Es gibt nichts aus und endet mit Exit-Code 1.',
              'Es gibt `i ist 1` aus.',
              'Es gibt `i ist 0` aus.',
              'Es meldet einen Syntaxfehler.',
            ],
            answer: 0,
            hints: ['`i++` liefert den Wert **vor** dem Erhöhen.'],
            explanation:
              '`(( i++ ))` ergibt den alten Wert 0, also Exit-Code 1 – für `set -e` ein Fehler. Das Skript endet ohne Meldung. `(( i += 1 ))` ergibt 1 und ist sicher.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-set-5',
            kind: 'match',
            title: 'Optionen zuordnen',
            prompt: 'Ordne jeder Option ihre Wirkung zu.',
            pairs: [
              { left: 'set -e', right: 'Bei einem fehlgeschlagenen Befehl abbrechen' },
              { left: 'set -u', right: 'Unbekannte Variablen als Fehler behandeln' },
              { left: 'set -o pipefail', right: 'Fehler in der Mitte einer Pipe melden' },
              { left: 'set -x', right: 'Jeden Befehl vor dem Ausführen anzeigen' },
            ],
            hints: ['e = exit, u = unset, x = eXecute-Trace.'],
            explanation: '`-euo pipefail` ist das Sicherheitsnetz, `-x` eine Fehlersuch-Hilfe, die du nur vorübergehend einschaltest.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-set-6',
            kind: 'script',
            title: 'Sicherheitsnetz einziehen',
            fileName: 'kopie.sh',
            prompt:
              'Dieses Skript meldet „Kopiert“, auch wenn `cp` scheitert, und läuft ohne Argument einfach weiter. Mach es mit den `set`-Optionen aus dieser Lektion robust: Es soll beim ersten Fehler und bei einem fehlenden Argument sofort mit Exit-Code `1` abbrechen.',
            setup: { files: { 'da.txt': 'Inhalt\n' } },
            starter: `#!/bin/bash
quelle="$1"
cp "$quelle" "$quelle.bak"
echo "Kopiert: $quelle"
`,
            solution: `#!/bin/bash
set -euo pipefail
quelle="$1"
cp "$quelle" "$quelle.bak"
echo "Kopiert: $quelle"
`,
            tests: [
              {
                name: 'Datei vorhanden',
                args: ['da.txt'],
                expectStdout: 'Kopiert: da.txt',
                expectExit: 0,
                expectFiles: [{ path: 'da.txt.bak', contains: 'Inhalt' }],
              },
              { name: 'Datei fehlt', args: ['fehlt.txt'], expectStdout: '', expectExit: 1 },
              { name: 'kein Argument', args: [], expectStdout: '', expectExit: 1 },
            ],
            requires: [{ pattern: 'set\\s+-[a-z]*e', message: 'Schalte set -e ein.' }],
            hints: ['Eine einzige Zeile direkt unter dem Shebang genügt.', '`set -euo pipefail`'],
            explanation:
              '`-e` stoppt nach dem gescheiterten `cp` (Exit-Code 1). `-u` stoppt schon bei `quelle="$1"`, wenn kein Argument da ist – statt mit einem leeren Dateinamen weiterzuarbeiten.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u06-l6',
      title: 'Benutzung prüfen, Fehler melden, Exit-Codes',
      blocks: [
        { type: 'diagram', name: 'streams', caption: 'Ergebnisse nach stdout (1), Meldungen und Fehler nach stderr (2).' },
        {
          type: 'flow',
          steps: [
            { icon: '🔢', title: 'Argumente zählen', text: 'Falsch? → `usage >&2`, `exit 2`' },
            { icon: '🔍', title: 'Eingaben prüfen', text: 'Datei fehlt? → Meldung `>&2`, `exit 1`' },
            { icon: '⚙️', title: 'Arbeit erledigen', text: 'Ergebnis nach stdout' },
            { icon: '✅', title: 'Erfolg', text: 'Ende mit Code 0' },
          ],
        },
        {
          type: 'text',
          md: '`>&2` leitet die Ausgabe eines Befehls auf **stderr** (Kanal 2) um. So landen Fehlermeldungen nicht in Dateien oder Pipes, die eigentlich nur Ergebnisse erwarten, sondern bleiben im Terminal sichtbar.',
        },
        {
          type: 'compare',
          items: [
            {
              label: 'Fehler nach stdout',
              code: 'echo "Fehler: Datei fehlt"\nexit 1',
              tone: 'err',
              md: 'Bei `./zeilen.sh x > ergebnis.txt` steht die Fehlermeldung in der Ergebnisdatei – und niemand sieht sie.',
            },
            {
              label: 'Fehler nach stderr',
              code: 'echo "Fehler: Datei fehlt" >&2\nexit 1',
              tone: 'ok',
              md: 'Die Meldung erscheint im Terminal, `ergebnis.txt` bleibt sauber.',
            },
          ],
        },
        {
          type: 'code',
          title: 'Bausteine zum Wiederverwenden',
          code: `usage() {
  echo "Aufruf: $0 DATEI" >&2
}

fehler() {
  echo "Fehler: $*" >&2
  exit 1
}

main() {
  if (( $# != 1 )); then
    usage
    exit 2
  fi
  [[ -f $1 ]] || fehler "Datei nicht gefunden: $1"
  …
}`,
        },
        {
          type: 'table',
          head: ['Exit-Code', 'verwenden für'],
          rows: [
            ['`0`', 'alles geklappt'],
            ['`1`', 'Fehler bei der Arbeit (Datei fehlt, Kopieren scheitert)'],
            ['`2`', 'falsche Benutzung (fehlende oder zu viele Argumente)'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-usage-1',
            kind: 'predict',
            title: 'Was landet in der Datei?',
            prompt: 'Das Skript wird mit `bash skript.sh > aus.txt` gestartet. Was steht danach in `aus.txt`?',
            code: `echo "Ergebnis: 42"
echo "Warnung: nur geschätzt" >&2
echo "Fertig"`,
            options: ['Ergebnis: 42\nFertig', 'Ergebnis: 42\nWarnung: nur geschätzt\nFertig', 'Warnung: nur geschätzt'],
            expected: 'Ergebnis: 42\nFertig',
            hints: ['`>` leitet nur stdout um.'],
            explanation: 'Die Warnung geht über stderr und erscheint im Terminal. In `aus.txt` landet nur stdout.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-usage-2',
            kind: 'bug',
            title: 'Falsches Signal',
            prompt: 'Das Skript meldet bei falschem Aufruf die richtige Hilfe, aber ein aufrufendes Skript hält den Lauf trotzdem für erfolgreich. Welche Zeile ist falsch?',
            code: `#!/bin/bash
set -euo pipefail
if (( $# != 1 )); then
  echo "Aufruf: $0 DATEI" >&2
  exit 0
fi
wc -l < "$1"`,
            bugLines: [5],
            hints: ['Woran erkennt ein Aufrufer Erfolg oder Misserfolg?'],
            explanation: '`exit 0` bedeutet Erfolg. Für eine falsche Benutzung ist `exit 2` üblich – sonst laufen Ketten wie `./skript.sh && weiter` fälschlich weiter.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-usage-3',
            kind: 'fill',
            title: 'Fehlerfunktion',
            prompt: 'Ergänze die Funktion `fehler`: Sie schreibt ihre Meldung nach stderr und beendet das Skript mit Code 1.',
            code: `fehler() {
  echo "Fehler: $*" {{>&2|1>&2}}
  {{exit}} 1
}`,
            hints: ['stderr ist Kanal 2.', '`return` würde nur die Funktion beenden.'],
            explanation: '`>&2` schickt die Ausgabe auf stderr. `exit` – nicht `return` – beendet das ganze Skript, auch wenn es aus einer Funktion heraus aufgerufen wird.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-usage-4',
            kind: 'script',
            title: 'Zeilen zählen – aber richtig',
            fileName: 'zeilen.sh',
            prompt: `Schreibe \`zeilen.sh DATEI\` nach dem Grundgerüst (set -euo pipefail, Funktionen, \`main "$@"\`):

- Nicht genau ein Argument → \`Aufruf: zeilen.sh DATEI\` auf **stderr**, Exit-Code \`2\`.
- Datei fehlt → \`Fehler: Datei nicht gefunden: <datei>\` auf **stderr**, Exit-Code \`1\`.
- Sonst → \`<datei>: <anzahl> Zeilen\` auf stdout. Die Anzahl liefert \`wc -l < "$datei"\`.`,
            setup: { files: { 'daten.txt': 'eins\nzwei\ndrei\n' } },
            starter: `#!/bin/bash
set -euo pipefail

main() {
  local datei=$1
  echo "$datei: $(wc -l < "$datei") Zeilen"
}

main "$@"
`,
            solution: `#!/bin/bash
#
# zeilen.sh – zählt die Zeilen einer Datei
# Aufruf: zeilen.sh DATEI
set -euo pipefail

usage() {
  echo "Aufruf: $0 DATEI" >&2
}

fehler() {
  echo "Fehler: $*" >&2
  exit 1
}

main() {
  if (( $# != 1 )); then
    usage
    exit 2
  fi
  local datei=$1
  [[ -f $datei ]] || fehler "Datei nicht gefunden: $datei"
  echo "$datei: $(wc -l < "$datei") Zeilen"
}

main "$@"
`,
            tests: [
              { name: 'daten.txt', args: ['daten.txt'], expectStdout: 'daten.txt: 3 Zeilen', expectExit: 0 },
              { name: 'kein Argument', args: [], expectStdout: '', expectStderrContains: ['Aufruf: zeilen.sh DATEI'], expectExit: 2 },
              { name: 'zu viele Argumente', args: ['a', 'b'], expectStdout: '', expectStderrContains: ['Aufruf: zeilen.sh DATEI'], expectExit: 2 },
              {
                name: 'Datei fehlt',
                args: ['fehlt.txt'],
                expectStdout: '',
                expectStderrContains: ['Fehler: Datei nicht gefunden: fehlt.txt'],
                expectExit: 1,
              },
            ],
            requires: [
              { pattern: '>&2', message: 'Schreibe Fehlermeldungen mit >&2 nach stderr.' },
              { pattern: '^main "\\$@"', message: 'Starte das Skript mit main "$@" in der letzten Zeile.' },
            ],
            hints: [
              'Prüfe zuerst `$#` in `main`, bevor du `$1` benutzt – sonst bricht `set -u` vorher ab.',
              'Datei prüfen: `[[ -f $datei ]] || fehler "Datei nicht gefunden: $datei"`',
            ],
            explanation:
              'Die Prüfungen stehen vor der eigentlichen Arbeit. Ergebnisse gehen nach stdout, Meldungen nach stderr – so kann man `./zeilen.sh x > ergebnis.txt` gefahrlos nutzen. Die Exit-Codes 2 und 1 sagen Aufrufern, *was* schiefging.',
          },
        },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u06-l7',
      title: 'Praxis',
      blocks: [
        {
          type: 'fsTree',
          title: 'Checkliste für jedes Skript',
          root: {
            name: 'mein-skript.sh',
            children: [
              { name: '#!/usr/bin/env bash', note: 'Shebang' },
              { name: '# Kopfkommentar', note: 'Zweck und Aufruf' },
              { name: 'set -euo pipefail', note: 'Sicherheitsnetz' },
              { name: 'readonly KONSTANTEN', note: 'feste Werte' },
              { name: 'usage() / fehler()', note: 'Meldungen nach stderr' },
              { name: 'funktionen()', note: 'mit local' },
              { name: 'main()', note: 'prüfen → arbeiten' },
              { name: 'main "$@"', note: 'Start' },
            ],
          },
        },
        {
          type: 'text',
          md: 'Die Praxisaufgaben fügen alles zusammen: Funktionen, Arrays, Prüfungen, stderr und Exit-Codes. Halte dich an das Grundgerüst – es macht auch große Skripte übersichtlich.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-praxis-1',
            kind: 'terminal',
            title: 'Gerüst per Here-Doc',
            prompt: `Erstelle im Terminal mit einem Here-Doc (\`cat > hallo.sh <<'EOF'\` … \`EOF\`) das Skript \`hallo.sh\`:

- Shebang und \`set -euo pipefail\`
- eine Funktion \`main\`, die \`Hallo, <name>!\` ausgibt – Name aus \`$1\`, Standard \`Welt\` (\`\${1:-Welt}\`)
- als letzte Zeile \`main "$@"\`

Mach es ausführbar und starte es mit \`./hallo.sh Linux\`.`,
            hints: [
              'Das Here-Doc mit `<<\'EOF\'` in Anführungszeichen verhindert, dass `$1` schon beim Schreiben ersetzt wird.',
              'Inhalt: `#!/bin/bash`, `set -euo pipefail`, `main() { echo "Hallo, ${1:-Welt}!"; }`, `main "$@"`',
            ],
            checks: [
              { label: 'set -euo pipefail', type: 'fileContains', path: 'hallo.sh', text: 'set -euo pipefail' },
              { label: 'Start mit main "$@"', type: 'fileContains', path: 'hallo.sh', text: 'main "$@"' },
              { label: 'hallo.sh ist ausführbar', type: 'executable', path: 'hallo.sh' },
              { label: 'Ausgabe „Hallo, Linux!“', type: 'outputContains', text: 'Hallo, Linux!' },
            ],
            solution: [
              `cat > hallo.sh <<'EOF'
#!/bin/bash
set -euo pipefail

main() {
  echo "Hallo, \${1:-Welt}!"
}

main "$@"
EOF`,
              'chmod +x hallo.sh',
              './hallo.sh Linux',
            ],
            explanation:
              'Mit `${1:-Welt}` ist das Argument optional – trotz `set -u` gibt es keinen Fehler, wenn es fehlt. `main "$@"` reicht „Linux“ als `$1` an `main` weiter.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-praxis-2',
            kind: 'script',
            title: 'Zahlenstatistik',
            fileName: 'stats.sh',
            prompt: `Schreibe \`stats.sh ZAHL...\`. Es speichert die Argumente in einem Array und gibt aus:

\`\`\`
Anzahl: <n>
Summe: <summe>
Minimum: <min>
Maximum: <max>
Durchschnitt: <Durchschnitt, auf ganze Zahl abgerundet>
\`\`\`

Nutze Funktionen (z. B. \`summe\`, \`minimum\`, \`maximum\`), die ihr Ergebnis per \`echo\` zurückgeben. Erlaubt sind nur Zahlen aus Ziffern (0, 1, 2, …).

- Ohne Argumente: \`Aufruf: stats.sh ZAHL...\` auf stderr, Exit-Code \`2\`.
- Keine gültige Zahl: \`Keine Zahl: <wert>\` auf stderr, Exit-Code \`1\`, keine Ausgabe auf stdout.`,
            starter: `#!/bin/bash
set -euo pipefail

summe() {
  echo 0
}

main() {
  local zahlen=("$@")
  echo "Anzahl: \${#zahlen[@]}"
  echo "Summe: $(summe "\${zahlen[@]}")"
}

main "$@"
`,
            solution: `#!/bin/bash
#
# stats.sh – einfache Statistik über ganze Zahlen
# Aufruf: stats.sh ZAHL...
set -euo pipefail

usage() {
  echo "Aufruf: $0 ZAHL..." >&2
}

ist_zahl() {
  [[ -n $1 && $1 != *[!0-9]* ]]
}

summe() {
  local s=0 z
  for z in "$@"; do
    s=$(( s + z ))
  done
  echo "$s"
}

minimum() {
  local min=$1 z
  for z in "$@"; do
    if (( z < min )); then
      min=$z
    fi
  done
  echo "$min"
}

maximum() {
  local max=$1 z
  for z in "$@"; do
    if (( z > max )); then
      max=$z
    fi
  done
  echo "$max"
}

main() {
  if (( $# == 0 )); then
    usage
    exit 2
  fi

  local zahlen=("$@")
  local z
  for z in "\${zahlen[@]}"; do
    if ! ist_zahl "$z"; then
      echo "Keine Zahl: $z" >&2
      exit 1
    fi
  done

  local anzahl=\${#zahlen[@]}
  local s
  s=$(summe "\${zahlen[@]}")

  echo "Anzahl: $anzahl"
  echo "Summe: $s"
  echo "Minimum: $(minimum "\${zahlen[@]}")"
  echo "Maximum: $(maximum "\${zahlen[@]}")"
  echo "Durchschnitt: $(( s / anzahl ))"
}

main "$@"
`,
            tests: [
              {
                name: '4 9 2 5',
                args: ['4', '9', '2', '5'],
                expectStdout: 'Anzahl: 4\nSumme: 20\nMinimum: 2\nMaximum: 9\nDurchschnitt: 5',
                expectExit: 0,
              },
              {
                name: '10 3 (abgerundet)',
                args: ['10', '3'],
                expectStdout: 'Anzahl: 2\nSumme: 13\nMinimum: 3\nMaximum: 10\nDurchschnitt: 6',
                expectExit: 0,
              },
              { name: 'eine Zahl', args: ['7'], expectStdout: 'Anzahl: 1\nSumme: 7\nMinimum: 7\nMaximum: 7\nDurchschnitt: 7', expectExit: 0 },
              { name: 'ungültig', args: ['3', 'abc'], expectStdout: '', expectStderrContains: ['Keine Zahl: abc'], expectExit: 1 },
              { name: 'ohne Argumente', args: [], expectStdout: '', expectStderrContains: ['Aufruf: stats.sh ZAHL...'], expectExit: 2 },
            ],
            requires: [
              { pattern: '=\\(\\s*"\\$@"\\s*\\)', message: 'Speichere die Argumente in einem Array: zahlen=("$@").' },
              { pattern: '\\w+\\s*\\(\\)\\s*\\{', message: 'Verwende Funktionen.' },
              { pattern: '>&2', message: 'Schreibe Fehlermeldungen nach stderr.' },
            ],
            hints: [
              'Prüfe erst alle Werte (`*[!0-9]*` erkennt Nicht-Ziffern), dann rechne.',
              'Funktionen bekommen das ganze Array: `summe "${zahlen[@]}"`, darin `for z in "$@"`.',
              'Durchschnitt: `$(( s / anzahl ))` rundet automatisch ab.',
            ],
            explanation:
              'Jede Funktion erledigt genau eine Rechnung und gibt das Ergebnis per `echo` zurück. Weil alle Prüfungen vor der ersten Ausgabe laufen, bleibt stdout bei Fehlern leer. `$(( ))` rechnet nur mit ganzen Zahlen, 13 / 2 ergibt also 6.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-dispatch-1',
            kind: 'fill',
            title: 'Unterbefehle verteilen',
            prompt: `Ein Werkzeug \`todo.sh\` kennt zwei **Unterbefehle**: \`todo.sh add TEXT…\` und \`todo.sh list\`. Jeder Unterbefehl ist eine eigene Funktion (\`cmd_add\`, \`cmd_list\`, dazu \`usage\`). \`main\` schaut nur auf das erste Wort und verteilt.

Ergänze die Lücken:

- Wegen \`set -u\` darf ein fehlendes \`$1\` keinen Fehler auslösen – es soll dann leer sein.
- \`cmd_add\` soll nur den Text bekommen, nicht das Wort \`add\`.
- Alles Unbekannte (auch ein leerer Aufruf) zeigt die Hilfe und endet mit dem Code für falsche Benutzung.`,
            code: `main() {
  case "\${1{{:-}}}" in
    add)
      {{shift}}
      cmd_add {{"$@"}}
      ;;
    list)
      cmd_list
      {{;;}}
    {{*}})
      usage
      exit {{2}}
      ;;
  esac
}

main "$@"`,
            hints: [
              '`${1:-Standard}` setzt einen Ersatzwert ein, wenn `$1` fehlt. Hier soll der Ersatz leer sein.',
              'Ein `shift` entfernt `add`. Danach reichst du **alle** übrigen Argumente einzeln geschützt weiter.',
              'Lösung der Reihe nach: `:-`, `shift`, `"$@"`, `;;`, `*`, `2`.',
            ],
            explanation:
              '`${1:-}` ergibt einen leeren Text statt eines Fehlers, wenn kein Argument da ist – dann greift `*)`. Nach `shift` steht der Text in `$1`, `$2` …, und `"$@"` reicht ihn vollständig an `cmd_add` weiter. Exit-Code `2` heißt „falsch bedient“. So bleibt `main` kurz: Es verteilt nur, die Arbeit steckt in den Funktionen.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-praxis-3',
            kind: 'script',
            title: 'Notiz-Werkzeug',
            fileName: 'notizen.sh',
            prompt: `Baue \`notizen.sh\` mit Unterbefehlen. Die Notizen stehen in \`notizen.txt\` (eine pro Zeile).

- \`add TEXT\` → hängt TEXT an und gibt \`Notiz gespeichert.\` aus
- \`list\` → gibt alle Notizen nummeriert aus (\`1. …\`, \`2. …\`); ohne Notizen: \`Keine Notizen.\`
- \`count\` → \`<anzahl> Notizen\` (ohne Datei: \`0 Notizen\`)
- kein Unterbefehl, \`add\` ohne Text → \`Aufruf: …\` auf stderr, Exit-Code \`2\`
- unbekannter Unterbefehl → \`Unbekannter Befehl: <befehl>\` auf stderr, Exit-Code \`2\`

Verwende das Grundgerüst mit \`set -euo pipefail\`, einer Funktion pro Unterbefehl und \`main "$@"\`.`,
            starter: `#!/bin/bash
set -euo pipefail

readonly DATEI="notizen.txt"

main() {
  echo "TODO"
}

main "$@"
`,
            solution: `#!/bin/bash
#
# notizen.sh – einfache Notizverwaltung
# Aufruf: notizen.sh add TEXT | list | count
set -euo pipefail

readonly DATEI="notizen.txt"

usage() {
  echo "Aufruf: $0 add TEXT | list | count" >&2
}

notiz_add() {
  echo "$1" >> "$DATEI"
  echo "Notiz gespeichert."
}

notiz_list() {
  if [[ ! -s $DATEI ]]; then
    echo "Keine Notizen."
    return 0
  fi
  local nr=0 zeile
  while IFS= read -r zeile; do
    nr=$(( nr + 1 ))
    echo "$nr. $zeile"
  done < "$DATEI"
}

notiz_count() {
  local anzahl=0
  if [[ -f $DATEI ]]; then
    anzahl=$(wc -l < "$DATEI")
  fi
  echo "$anzahl Notizen"
}

main() {
  if (( $# == 0 )); then
    usage
    exit 2
  fi
  local befehl=$1
  shift
  case "$befehl" in
    add)
      if (( $# != 1 )); then
        usage
        exit 2
      fi
      notiz_add "$1"
      ;;
    list) notiz_list ;;
    count) notiz_count ;;
    *)
      echo "Unbekannter Befehl: $befehl" >&2
      usage
      exit 2
      ;;
  esac
}

main "$@"
`,
            tests: [
              {
                name: 'add',
                args: ['add', 'Milch kaufen'],
                expectStdout: 'Notiz gespeichert.',
                expectExit: 0,
                expectFiles: [{ path: 'notizen.txt', equals: 'Milch kaufen\n' }],
              },
              {
                name: 'add hängt an',
                args: ['add', 'Sport'],
                setup: { files: { 'notizen.txt': 'Milch kaufen\n' } },
                expectStdout: 'Notiz gespeichert.',
                expectFiles: [{ path: 'notizen.txt', equals: 'Milch kaufen\nSport\n' }],
              },
              {
                name: 'list',
                args: ['list'],
                setup: { files: { 'notizen.txt': 'Milch kaufen\nSport\n' } },
                expectStdout: '1. Milch kaufen\n2. Sport',
                expectExit: 0,
              },
              { name: 'list ohne Datei', args: ['list'], expectStdout: 'Keine Notizen.', expectExit: 0 },
              {
                name: 'count',
                args: ['count'],
                setup: { files: { 'notizen.txt': 'a\nb\nc\n' } },
                expectStdout: '3 Notizen',
                expectExit: 0,
              },
              { name: 'count ohne Datei', args: ['count'], expectStdout: '0 Notizen', expectExit: 0 },
              { name: 'ohne Befehl', args: [], expectStdout: '', expectStderrContains: ['Aufruf:'], expectExit: 2 },
              { name: 'add ohne Text', args: ['add'], expectStdout: '', expectStderrContains: ['Aufruf:'], expectExit: 2 },
              {
                name: 'unbekannt',
                args: ['delete'],
                expectStdout: '',
                expectStderrContains: ['Unbekannter Befehl: delete'],
                expectExit: 2,
              },
            ],
            requires: [
              { pattern: 'set -euo pipefail', message: 'Verwende set -euo pipefail.' },
              { pattern: '^main "\\$@"', message: 'Starte das Skript mit main "$@".' },
              { pattern: '\\bcase\\b', message: 'Verteile die Unterbefehle mit case.' },
            ],
            hints: [
              'In `main`: erst `$#` prüfen, dann `befehl=$1; shift` und ein `case "$befehl" in add) … ;; list) … ;; count) … ;; *) … ;; esac`.',
              'Zum Nummerieren in `notiz_list`: `nr=$(( nr + 1 ))` – **nicht** `(( nr++ ))`, das bricht mit `set -e` beim ersten Mal ab.',
              'Anzahl der Zeilen: `wc -l < "$DATEI"`.',
            ],
            explanation:
              'Jeder Unterbefehl ist eine eigene Funktion, `main` verteilt nur noch. Nach `shift` steht der Text für `add` in `$1`. Mit `set -u` ist ein Zugriff auf ein fehlendes `$1` ein Fehler – darum prüft `main` die Anzahl, bevor es zugreift.',
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'u06-praxis-4',
            kind: 'predict',
            title: 'Alles zusammen',
            prompt: 'Was gibt das Skript aus?',
            code: `zaehler=0
erhoehe() {
  local schritt=\${1:-1}
  zaehler=$(( zaehler + schritt ))
  (( zaehler < 5 ))
}
erhoehe
erhoehe 3
echo "$zaehler $?"
erhoehe 3 || echo "Grenze erreicht: $zaehler"`,
            expected: '4 0\nGrenze erreicht: 7',
            hints: [
              '`${1:-1}` nimmt 1, wenn kein Argument übergeben wurde.',
              'Der Exit-Code der Funktion ist der ihres letzten Befehls.',
            ],
            explanation:
              'Erst +1, dann +3 → 4. `4 < 5` ist wahr, also war der letzte Exit-Code 0. Der dritte Aufruf erhöht auf 7, `7 < 5` ist falsch → Code 1 → `||` greift. `zaehler` ist global, weil es nicht `local` ist.',
          },
        },
      ],
    },
  ],
};
