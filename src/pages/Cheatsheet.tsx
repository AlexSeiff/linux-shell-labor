import { useState } from 'react';

const SECTIONS: { icon: string; title: string; rows: [string, string][] }[] = [
  {
    icon: '🧭',
    title: 'Navigieren',
    rows: [
      ['pwd', 'aktuelles Verzeichnis anzeigen'],
      ['ls -la', 'alle Dateien mit Details'],
      ['cd ordner', 'in Ordner wechseln'],
      ['cd ..  /  cd ~  /  cd -', 'eine Ebene hoch / nach Hause / zurück'],
    ],
  },
  {
    icon: '📁',
    title: 'Dateien & Ordner',
    rows: [
      ['mkdir -p a/b/c', 'Ordner samt Eltern anlegen'],
      ['touch datei', 'leere Datei anlegen'],
      ['cp quelle ziel', 'kopieren (-r für Ordner)'],
      ['mv alt neu', 'verschieben / umbenennen'],
      ['rm datei  /  rm -r ordner', 'löschen – ohne Papierkorb!'],
      ['cat · head -n 5 · tail -n 5', 'Datei / Anfang / Ende anzeigen'],
    ],
  },
  {
    icon: '📜',
    title: 'Skript starten',
    rows: [
      ['#!/usr/bin/env bash', 'Shebang: erste Zeile'],
      ['chmod +x skript.sh', 'ausführbar machen'],
      ['./skript.sh arg1 arg2', 'als eigener Prozess starten'],
      ['bash skript.sh', 'ohne x-Recht starten'],
      ['source skript.sh', 'in der aktuellen Shell ausführen'],
      ['bash -x skript.sh', 'jeden Schritt anzeigen (Debug)'],
    ],
  },
  {
    icon: '📦',
    title: 'Variablen',
    rows: [
      ['name="Wert"', 'zuweisen – keine Leerzeichen um ='],
      ['"$name"  "${name}"', 'lesen – immer in Anführungszeichen'],
      ['x=$(befehl)', 'Ausgabe eines Befehls speichern'],
      ['n=$(( a + 1 ))', 'rechnen (nur ganze Zahlen)'],
      ['export VAR=1', 'an Kind-Prozesse vererben'],
      ['readonly MAX=5', 'Konstante'],
    ],
  },
  {
    icon: '🎯',
    title: 'Parameter',
    rows: [
      ['$0 · $1 … $9 · ${10}', 'Skriptname · Argumente'],
      ['$#', 'Anzahl Argumente'],
      ['"$@"', 'alle Argumente einzeln'],
      ['$?', 'Exit-Code des letzten Befehls'],
      ['shift', 'Argumente um eins nach links'],
    ],
  },
  {
    icon: '✂️',
    title: 'Parameter-Expansion',
    rows: [
      ['${v:-standard}', 'Standardwert, falls leer'],
      ['${#v}', 'Länge'],
      ['${datei%.txt}', 'Ende abschneiden'],
      ['${pfad##*/}', 'alles bis zum letzten / weg'],
      ['${v//alt/neu}', 'alle Vorkommen ersetzen'],
      ['${v^^}  ${v,,}', 'GROSS / klein'],
    ],
  },
  {
    icon: '🚦',
    title: 'Bedingungen',
    rows: [
      ['if [[ … ]]; then … elif … else … fi', 'Verzweigung'],
      ['-f datei · -d ordner · -e pfad', 'Datei / Ordner / existiert'],
      ['-z "$s" · -n "$s"', 'leer / nicht leer'],
      ['"$a" == "$b" · !=', 'Text gleich / ungleich'],
      ['$a -eq $b · -lt · -gt', 'Zahlen vergleichen'],
      ['(( a > 5 ))', 'Zahlen mit Rechenzeichen'],
      ['cmd && ok || fehler', 'nur bei Erfolg / Fehler'],
    ],
  },
  {
    icon: '🔀',
    title: 'case',
    rows: [
      ['case "$1" in', 'Wert prüfen'],
      ['  start|run) … ;;', 'Muster mit Alternativen'],
      ['  *.txt) … ;;', 'Glob-Muster'],
      ['  *) … ;;', 'alles andere'],
      ['esac', 'Ende'],
    ],
  },
  {
    icon: '🔁',
    title: 'Schleifen',
    rows: [
      ['for x in a b c; do … done', 'über eine Liste'],
      ['for f in *.txt; do … done', 'über Dateien'],
      ['for i in {1..5}', 'Zahlenbereich'],
      ['for (( i=0; i<5; i++ ))', 'Zählschleife'],
      ['while [[ … ]]; do … done', 'solange wahr'],
      ['while IFS= read -r z; do … done < f', 'Datei zeilenweise'],
      ['break · continue', 'abbrechen · nächster Durchlauf'],
    ],
  },
  {
    icon: '🧩',
    title: 'Funktionen & Arrays',
    rows: [
      ['f() { local a="$1"; … }', 'Funktion mit lokaler Variable'],
      ['return 1', 'Exit-Code der Funktion'],
      ['x=$(f arg)', 'Ausgabe einer Funktion übernehmen'],
      ['arr=(a b c)', 'Array anlegen'],
      ['"${arr[@]}" · ${#arr[@]}', 'alle Elemente · Anzahl'],
      ['arr+=(d)', 'anhängen'],
    ],
  },
  {
    icon: '🛡️',
    title: 'Robuste Skripte',
    rows: [
      ['set -euo pipefail', 'bei Fehlern abbrechen'],
      ['echo "Fehler" >&2', 'Meldung nach stderr'],
      ['exit 1', 'mit Fehler beenden'],
      ['[[ $# -ge 1 ]] || usage', 'Argumente prüfen'],
      ['main "$@"', 'Einstiegspunkt am Ende'],
      ['trap aufraeumen EXIT', 'beim Beenden aufräumen'],
    ],
  },
  {
    icon: '↪️',
    title: 'Umleitungen',
    rows: [
      ['> datei · >> datei', 'überschreiben · anhängen'],
      ['2> fehler.log', 'nur Fehler umleiten'],
      ['> alles.log 2>&1', 'beides in eine Datei'],
      ['> /dev/null', 'Ausgabe wegwerfen'],
      ['< eingabe.txt', 'aus Datei lesen'],
      ["cat <<'EOF' … EOF", 'Here-Doc: mehrzeiliger Text'],
    ],
  },
  {
    icon: '🔧',
    title: 'Textwerkzeuge',
    rows: [
      ['grep -i -v -c -n muster', 'Zeilen suchen'],
      ['sort -n -r -u', 'sortieren'],
      ['uniq -c', 'Duplikate zählen (nach sort!)'],
      ['cut -d: -f1', 'Spalte ausschneiden'],
      ['wc -l', 'Zeilen zählen'],
      ["tr 'a-z' 'A-Z'", 'Zeichen ersetzen'],
      ["sed 's/alt/neu/g'", 'Text ersetzen'],
      ["awk '{print $2}'", 'Feld ausgeben'],
      ['sort | uniq -c | sort -rn | head', 'Top-Liste'],
    ],
  },
  {
    icon: '⏰',
    title: 'cron',
    rows: [
      ['crontab -e', 'eigene Aufträge bearbeiten'],
      ['Min Std Tag Monat Wochentag', 'Reihenfolge der Felder'],
      ['0 2 * * * /pfad/backup.sh', 'täglich um 2:00'],
      ['*/15 * * * *', 'alle 15 Minuten'],
      ['0 8 * * 1-5', 'werktags um 8:00'],
    ],
  },
];

export function Cheatsheet() {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const sections = SECTIONS.map((s) => ({
    ...s,
    rows: needle ? s.rows.filter((r) => (r[0] + ' ' + r[1] + ' ' + s.title).toLowerCase().includes(needle)) : s.rows,
  })).filter((s) => s.rows.length);

  return (
    <main className="page">
      <div className="page-head">
        <h1>Spickzettel</h1>
        <p>Die wichtigste Syntax auf einen Blick.</p>
        <input className="search" placeholder="Suchen, z. B. „grep“ oder „Schleife“ …" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Spickzettel durchsuchen" />
      </div>
      <div className="cheat-grid" style={{ marginTop: 24 }}>
        {sections.map((s) => (
          <section className="cheat" key={s.title}>
            <h3>{s.icon} {s.title}</h3>
            {s.rows.map(([c, d]) => (
              <div className="cheat-row" key={c}>
                <code>{c}</code>
                <span>{d}</span>
              </div>
            ))}
          </section>
        ))}
        {sections.length === 0 && <p>Nichts gefunden.</p>}
      </div>
    </main>
  );
}
