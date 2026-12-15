import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { RunResult, Shell } from '../shell/api';
import { HOME, HOSTNAME, USER } from '../shell/api';

interface Entry {
  cwd: string;
  cmd: string;
  out: string;
  err: string;
}

interface Props {
  shell: Shell;
  title?: string;
  /** Wird nach jedem Befehl aufgerufen. */
  onRun?: (cmd: string, result: RunResult) => void;
  suggestions?: string[];
  tall?: boolean;
  /** Wechselt bei Reset, damit der Verlauf geleert wird. */
  resetKey?: number;
  intro?: string;
  actions?: ReactNode;
}

export function displayPath(cwd: string): string {
  if (cwd === HOME) return '~';
  if (cwd.startsWith(HOME + '/')) return '~' + cwd.slice(HOME.length);
  return cwd;
}

export function Prompt({ cwd }: { cwd: string }) {
  return (
    <span className="shell-prompt">
      {USER}@{HOSTNAME}:<span className="path">{displayPath(cwd)}</span>$
    </span>
  );
}

/** Interaktives Terminal auf Basis der Übungs-Shell. */
export function Terminal({ shell, title = 'Terminal', onRun, suggestions, tall, resetKey, intro, actions }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const historyRef = useRef<string[]>([]);

  useEffect(() => {
    setEntries([]);
    setInput('');
    historyRef.current = [];
  }, [resetKey, shell]);

  useEffect(() => {
    const el = screenRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries]);

  const run = (raw: string) => {
    const cmd = raw.replace(/\s+$/, '');
    const cwd = shell.cwd;
    if (cmd.trim()) historyRef.current.push(cmd);
    setHistIdx(null);
    setInput('');
    if (cmd.trim() === 'clear') {
      setEntries([]);
      return;
    }
    if (!cmd.trim()) {
      setEntries((e) => [...e, { cwd, cmd: '', out: '', err: '' }]);
      return;
    }
    let result: RunResult;
    try {
      result = shell.exec(cmd);
    } catch (e) {
      result = { stdout: '', stderr: `Interner Fehler der Übungs-Shell: ${(e as Error).message}\n`, exitCode: 1 };
    }
    setEntries((e) => [...e, { cwd, cmd, out: result.stdout, err: result.stderr }]);
    onRun?.(cmd, result);
  };

  const complete = () => {
    const ta = inputRef.current;
    if (!ta) return;
    const pos = ta.selectionStart;
    const before = input.slice(0, pos);
    const m = before.match(/(\S*)$/);
    const word = m?.[1] ?? '';
    const slash = word.lastIndexOf('/');
    const dirPart = slash >= 0 ? word.slice(0, slash + 1) : '';
    const base = slash >= 0 ? word.slice(slash + 1) : word;
    const dir = shell.fs.resolve(dirPart || '.', shell.cwd);
    let names: string[] = [];
    try {
      names = shell.fs.isDir(dir) ? shell.fs.list(dir).filter((n) => n.startsWith(base) && (base.startsWith('.') || !n.startsWith('.'))) : [];
    } catch {
      names = [];
    }
    if (names.length === 0) return;
    let completion: string;
    if (names.length === 1) {
      const full = shell.fs.resolve(dirPart + names[0], shell.cwd);
      completion = names[0]! + (shell.fs.isDir(full) ? '/' : ' ');
    } else {
      let prefix = names[0]!;
      for (const n of names) while (!n.startsWith(prefix)) prefix = prefix.slice(0, -1);
      if (prefix.length <= base.length) {
        setEntries((e) => [...e, { cwd: shell.cwd, cmd: input, out: names.join('  ') + '\n', err: '' }]);
        return;
      }
      completion = prefix;
    }
    const next = before.slice(0, before.length - base.length) + completion + input.slice(pos);
    setInput(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const hist = historyRef.current;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      run(input);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      complete();
    } else if (e.key === 'ArrowUp' && !input.includes('\n')) {
      if (!hist.length) return;
      e.preventDefault();
      const i = histIdx === null ? hist.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(i);
      setInput(hist[i]!);
    } else if (e.key === 'ArrowDown' && !input.includes('\n')) {
      if (histIdx === null) return;
      e.preventDefault();
      const i = histIdx + 1;
      if (i >= hist.length) {
        setHistIdx(null);
        setInput('');
      } else {
        setHistIdx(i);
        setInput(hist[i]!);
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    } else if (e.key === 'c' && e.ctrlKey && inputRef.current?.selectionStart === inputRef.current?.selectionEnd) {
      e.preventDefault();
      setEntries((en) => [...en, { cwd: shell.cwd, cmd: input + '^C', out: '', err: '' }]);
      setInput('');
    }
  };

  const rows = input.split('\n').length;

  return (
    <div className="shell">
      <div className="term-bar">
        <span className="dots"><i /><i /><i /></span>
        <span className="title">{title}</span>
        <span className="actions">{actions}</span>
      </div>
      <div
        className={`shell-screen${tall ? ' tall' : ''}`}
        ref={screenRef}
        onMouseUp={() => {
          if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
        }}
      >
        {intro && entries.length === 0 && <div className="shell-info">{intro}</div>}
        {entries.map((en, i) => (
          <div className="shell-entry" key={i}>
            <Prompt cwd={en.cwd} /> {en.cmd}
            {en.out && <div>{en.out.replace(/\n$/, '')}</div>}
            {en.err && <div className="shell-err">{en.err.replace(/\n$/, '')}</div>}
          </div>
        ))}
        <div className="shell-input-row">
          <Prompt cwd={shell.cwd} />
          <textarea
            ref={inputRef}
            value={input}
            rows={rows}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label="Befehl eingeben"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </div>
      </div>
      {suggestions && suggestions.length > 0 && (
        <div className="suggestions">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => run(s)} title="Befehl ausführen">
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="shell-hint">
        <span><kbd>Enter</kbd> ausführen</span>
        <span><kbd>Shift</kbd>+<kbd>Enter</kbd> neue Zeile</span>
        <span><kbd>↑</kbd> Verlauf</span>
        <span><kbd>Tab</kbd> vervollständigen</span>
        <span><kbd>clear</kbd> Bildschirm leeren</span>
      </div>
    </div>
  );
}
