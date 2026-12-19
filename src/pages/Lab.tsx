import { useEffect, useState } from 'react';
import type { RunResult } from '../shell/api';
import { HOME } from '../shell/api';
import type { MiniShell } from '../shell';
import { createShell } from '../lib/grading';
import { clearLab, loadLab, saveLab, type LabEditor } from '../lib/labStorage';
import { Editor } from '../components/Editor';
import { Terminal } from '../components/Terminal';

const LAB_SETUP = {
  files: {
    'notizen.txt': 'Einkaufen\nLinux lernen\nSkript schreiben\n',
    'projekt/README.md': '# Mein Projekt\nEin kleines Übungsprojekt.\n',
    'projekt/daten/zahlen.txt': '42\n7\n19\n3\n88\n',
    'projekt/logs/app.log':
      '2026-12-14 08:01:12 INFO  start: Dienst gestartet\n2026-12-14 08:05:40 WARN  disk: 85% belegt\n2026-12-14 09:12:03 ERROR db: Verbindung abgelehnt\n2026-12-14 09:12:09 INFO  db: neuer Versuch\n2026-12-14 09:12:10 ERROR db: Verbindung abgelehnt\n2026-12-14 10:00:00 INFO  cron: Backup fertig\n',
    'hallo.sh': '#!/usr/bin/env bash\n# Begrüßt die Person aus dem ersten Argument\nname="${1:-Welt}"\necho "Hallo, $name!"\n',
  },
  dirs: ['.local/bin', 'backup'],
};

function listTree(shell: MiniShell, dir: string, depth = 0): string[] {
  if (depth > 3) return [];
  let names: string[] = [];
  try {
    names = shell.fs.list(dir).filter((n) => !n.startsWith('.') || n === '.local');
  } catch {
    return [];
  }
  return names.flatMap((n) => {
    const p = dir === '/' ? `/${n}` : `${dir}/${n}`;
    const isDir = shell.fs.isDir(p);
    const exec = !isDir && shell.fs.isExecutable(p);
    const line = `${'  '.repeat(depth)}${isDir ? '📁' : exec ? '⚙️' : '📄'} ${n}${isDir ? '/' : ''}`;
    return [line, ...(isDir ? listTree(shell, p, depth + 1) : [])];
  });
}

const DEFAULT_EDITOR: LabEditor = { fileName: 'hallo.sh', code: LAB_SETUP.files['hallo.sh'], args: 'Alex' };

/** Gespeichertes Labor wiederherstellen, sonst mit Beispieldateien starten. */
function initialLab(): { shell: MiniShell; editor: LabEditor } {
  const stored = loadLab();
  if (!stored) return { shell: createShell(LAB_SETUP), editor: DEFAULT_EDITOR };
  const shell = createShell(stored.setup);
  for (const [p, m] of Object.entries(stored.modes)) shell.fs.setMode(shell.fs.resolve(p, HOME), m);
  return { shell, editor: { ...DEFAULT_EDITOR, ...stored.editor } };
}

export function Lab() {
  const [initial] = useState(initialLab);
  const [shell, setShell] = useState(initial.shell);
  const [fileName, setFileName] = useState(initial.editor.fileName);
  const [code, setCode] = useState(initial.editor.code);
  const [args, setArgs] = useState(initial.editor.args);
  const [out, setOut] = useState<RunResult | null>(null);
  const [, setTick] = useState(0);
  const refresh = () => setTick((t) => t + 1);

  useEffect(() => {
    saveLab(shell, { fileName, code, args });
  });

  const reset = () => {
    if (!confirm('Alle Dateien im Labor und der Editor-Inhalt werden auf den Anfangszustand zurückgesetzt.')) return;
    clearLab();
    setShell(createShell(LAB_SETUP));
    setFileName(DEFAULT_EDITOR.fileName);
    setCode(DEFAULT_EDITOR.code);
    setArgs(DEFAULT_EDITOR.args);
    setOut(null);
  };

  const path = () => shell.fs.resolve(fileName, HOME);

  const save = () => {
    shell.fs.write(path(), code);
    refresh();
  };

  const load = () => {
    try {
      setCode(shell.fs.read(path()));
    } catch {
      setOut({ stdout: '', stderr: `${fileName}: Datei nicht gefunden\n`, exitCode: 1 });
    }
  };

  const run = () => {
    save();
    const a = args.match(/"[^"]*"|'[^']*'|\S+/g)?.map((x) => x.replace(/^["']|["']$/g, '')) ?? [];
    setOut(shell.runScript(code, { args: a, name: fileName }));
    refresh();
  };

  return (
    <main className="page">
      <div className="page-head">
        <h1>Freies Labor</h1>
        <p>
          Ein eigenes kleines Linux zum Experimentieren. Terminal und Editor teilen sich dasselbe Dateisystem: Was du im Editor speicherst, kannst du im Terminal mit <code>bash {fileName}</code> oder nach <code>chmod +x</code> mit <code>./{fileName}</code> starten. Deine Dateien bleiben in diesem Browser gespeichert.
        </p>
      </div>
      <div className="lab-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Terminal
            shell={shell}
            title="lernende@linux-labor"
            tall
            onRun={refresh}
            intro="Willkommen im Labor! Tipp: ls -la, cat notizen.txt, cd projekt, help"
            actions={
              <button type="button" className="term-btn" onClick={reset}>
                ↺ alles zurücksetzen
              </button>
            }
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>Dateien in ~</div>
            <pre className="lab-files">{listTree(shell, HOME).join('\n') || '(leer)'}</pre>
          </div>
        </div>
        <div className="script-panel">
          <div className="run-bar">
            <label>
              Datei
              <input value={fileName} onChange={(e) => setFileName(e.target.value)} aria-label="Dateiname" />
            </label>
            <button type="button" className="term-btn" onClick={load}>öffnen</button>
            <button type="button" className="term-btn" onClick={save}>speichern</button>
          </div>
          <Editor value={code} onChange={setCode} minLines={18} />
          <div className="run-bar">
            <label>
              bash {fileName}
              <input value={args} onChange={(e) => setArgs(e.target.value)} placeholder="Argumente" aria-label="Argumente" />
            </label>
            <button type="button" className="term-btn go" onClick={run}>▶ speichern & ausführen</button>
          </div>
          {out && (
            <div className="run-output">
              {out.stdout && <span>{out.stdout.replace(/\n$/, '')}{'\n'}</span>}
              {out.stderr && <span className="shell-err">{out.stderr.replace(/\n$/, '')}{'\n'}</span>}
              <span className="exit">[Exit-Code {out.exitCode}]</span>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
