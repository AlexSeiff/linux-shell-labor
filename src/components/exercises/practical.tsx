import { useCallback, useMemo, useState } from 'react';
import type { RunResult } from '../../shell/api';
import { checkRequires, createShell, evaluateChecks, expectedForTest, normalizeOutput, runScriptTest, type TestOutcome } from '../../lib/grading';
import { highlight } from '../../lib/highlight';
import { MdInline } from '../../lib/markdown';
import { Editor } from '../Editor';
import { Terminal } from '../Terminal';
import { Feedback } from './simple';
import type { KindProps } from './ExerciseView';

// ---------- Terminal-Aufgabe ----------

export function TerminalExercise({ ex, solved, showSolution, onSolved }: KindProps<'terminal'>) {
  const [shell, setShell] = useState(() => createShell(ex.setup));
  const [ctx, setCtx] = useState<{ commands: string[]; outputs: string[] }>({ commands: [], outputs: [] });
  const [state, setState] = useState<boolean[]>(() => ex.checks.map(() => false));
  const [done, setDone] = useState(false);

  const onRun = useCallback(
    (cmd: string, r: RunResult) => {
      const next = { commands: [...ctx.commands, cmd], outputs: [...ctx.outputs, r.stdout] };
      setCtx(next);
      const s = evaluateChecks(shell, ex.checks, next);
      setState(s);
      if (s.every(Boolean) && !done) {
        setDone(true);
        onSolved();
      }
    },
    [ctx, shell, ex.checks, done, onSolved],
  );

  const reset = () => {
    setShell(createShell(ex.setup));
    setCtx({ commands: [], outputs: [] });
    setState(ex.checks.map(() => false));
    setDone(false);
  };

  return (
    <>
      <ul className="checklist" aria-label="Ziele">
        {ex.checks.map((c, i) => (
          <li key={i} className={state[i] ? 'done' : ''}>
            <span className="box">{state[i] ? '✓' : ''}</span>
            <MdInline text={c.label} />
          </li>
        ))}
      </ul>
      <Terminal
        shell={shell}
        title={`Aufgabe · ${ex.title}`}
        onRun={onRun}
        actions={
          <button type="button" className="term-btn" onClick={reset}>
            ↺ neu starten
          </button>
        }
      />
      {done && <Feedback fb={{ tone: 'ok', text: 'Alle Ziele erreicht – stark!' }} />}
      {solved && !done && !showSolution && (
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>Schon gelöst – du kannst die Aufgabe trotzdem wiederholen.</p>
      )}
      {showSolution && (
        <div className="term">
          <div className="term-bar">
            <span className="dots"><i /><i /><i /></span>
            <span className="title">Musterlösung</span>
          </div>
          <pre>{ex.solution.map((s, i) => <div key={i}><span className="shell-prompt">$</span> {highlight(s)}</div>)}</pre>
        </div>
      )}
    </>
  );
}

// ---------- Skript-Aufgabe ----------

function splitArgs(s: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) out.push(m[1] ?? m[2] ?? m[3] ?? '');
  return out;
}

function OutputView({ r }: { r: RunResult }) {
  return (
    <>
      {r.stdout && <span>{r.stdout.replace(/\n$/, '')}{'\n'}</span>}
      {r.stderr && <span className="shell-err">{r.stderr.replace(/\n$/, '')}{'\n'}</span>}
      {!r.stdout && !r.stderr && <span className="exit">(keine Ausgabe){'\n'}</span>}
      <span className="exit">[Exit-Code {r.exitCode}]</span>
    </>
  );
}

export function ScriptExercise({ ex, solved, showSolution, onSolved }: KindProps<'script'>) {
  const draftKey = `shell-labor-entwurf:${ex.id}`;
  const [code, setCodeState] = useState(() => localStorage.getItem(draftKey) ?? ex.starter);
  const [args, setArgs] = useState(() => (ex.tests[0]?.args ?? []).map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' '));
  const [stdin, setStdin] = useState(ex.tests.find((t) => t.stdin)?.stdin ?? '');
  const [runOut, setRunOut] = useState<RunResult | null>(null);
  const [outcomes, setOutcomes] = useState<TestOutcome[] | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const fileName = ex.fileName ?? 'skript.sh';
  const usesStdin = ex.tests.some((t) => t.stdin !== undefined);

  const setCode = (v: string) => {
    setCodeState(v);
    setOutcomes(null);
    try {
      localStorage.setItem(draftKey, v);
    } catch {
      /* ignorieren */
    }
  };

  const run = () => {
    const shell = createShell(ex.setup);
    shell.fs.write(shell.fs.resolve(fileName, '/home/lernende'), code);
    setRunOut(shell.runScript(code, { args: splitArgs(args), stdin: usesStdin ? stdin.replace(/\\n/g, '\n') : undefined, name: fileName }));
  };

  const check = () => {
    const req = checkRequires(ex, code);
    setMissing(req);
    const res = ex.tests.map((t) => runScriptTest(ex, code, t));
    setOutcomes(res);
    if (req.length === 0 && res.every((r) => r.passed)) onSolved();
  };

  const expected = useMemo(() => (outcomes ? ex.tests.map((t) => expectedForTest(ex, t)) : null), [outcomes, ex]);
  const passed = outcomes?.filter((o) => o.passed).length ?? 0;
  const allOk = outcomes && passed === outcomes.length && missing.length === 0;

  return (
    <>
      <div className="script-panel">
        <div className="term-bar">
          <span className="dots"><i /><i /><i /></span>
          <span className="title">📝 {fileName}</span>
          <span className="actions">
            <button type="button" className="term-btn" onClick={() => setCode(ex.starter)}>↺ Vorlage</button>
          </span>
        </div>
        <Editor value={code} onChange={setCode} minLines={Math.max(6, ex.starter.split('\n').length + 2)} label={`Skript ${fileName}`} />
        <div className="run-bar">
          <label>
            bash {fileName}
            <input value={args} onChange={(e) => setArgs(e.target.value)} placeholder="Argumente" aria-label="Argumente" />
          </label>
          {usesStdin && (
            <label>
              stdin
              <input value={stdin.replace(/\n/g, '\\n')} onChange={(e) => setStdin(e.target.value)} aria-label="Eingabe (stdin), \n für Zeilenumbruch" />
            </label>
          )}
          <button type="button" className="term-btn" onClick={run}>▶ Ausführen</button>
          <button type="button" className="term-btn go" onClick={check}>✓ Prüfen ({ex.tests.length} {ex.tests.length === 1 ? 'Test' : 'Tests'})</button>
        </div>
        {runOut && (
          <div className="run-output" aria-live="polite">
            <span className="exit">$ bash {fileName} {args}{'\n'}</span>
            <OutputView r={runOut} />
          </div>
        )}
      </div>

      {missing.length > 0 && (
        <Feedback fb={{ tone: 'warn', text: missing.join(' ') }} />
      )}

      {outcomes && expected && (
        <div className="tests">
          {outcomes.map((o, i) => (
            <details key={i} className={`test-row ${o.passed ? 'pass' : 'fail'}`} open={!o.passed && outcomes.findIndex((x) => !x.passed) === i}>
              <summary>
                <span className="ti">{o.passed ? '✓' : '✗'}</span>
                <span>{o.name}</span>
                <code style={{ marginLeft: 'auto', fontSize: 12.5 }}>bash {fileName} {o.args.map((a) => (/\s/.test(a) || a === '' ? `"${a}"` : a)).join(' ')}</code>
              </summary>
              <div className="test-detail">
                {o.stdin !== undefined && <div className="args-line">stdin: {JSON.stringify(o.stdin)}</div>}
                {o.problems.length > 0 && (
                  <ul>{o.problems.map((p, j) => <li key={j}>{p}</li>)}</ul>
                )}
                <div className="out-compare">
                  <div>
                    <div className="lbl">Dein Skript</div>
                    <pre><OutputView r={o.result} /></pre>
                  </div>
                  <div>
                    <div className="lbl">Erwartet</div>
                    <pre>
                      {ex.tests[i]!.expectStdout !== undefined
                        ? normalizeOutput(ex.tests[i]!.expectStdout!) || '(keine Ausgabe)'
                        : normalizeOutput(expected[i]!.stdout) || '(keine Ausgabe)'}
                      {'\n'}
                      {ex.tests[i]!.expectExit !== undefined && <span className="exit">[Exit-Code {ex.tests[i]!.expectExit}]</span>}
                    </pre>
                  </div>
                </div>
              </div>
            </details>
          ))}
        </div>
      )}

      {outcomes && (allOk ? (
        <Feedback fb={{ tone: 'ok', text: outcomes.length === 1 ? 'Test bestanden!' : `Alle ${outcomes.length} Tests bestanden!` }} />
      ) : (
        <Feedback fb={{ tone: 'err', text: `${passed} von ${outcomes.length} ${outcomes.length === 1 ? 'Test' : 'Tests'} bestanden${missing.length ? ', Vorgaben nicht erfüllt' : ''}.` }} />
      ))}

      {solved && !outcomes && !showSolution && (
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>Schon gelöst – dein letzter Entwurf ist gespeichert.</p>
      )}

      {showSolution && (
        <div className="term">
          <div className="term-bar">
            <span className="dots"><i /><i /><i /></span>
            <span className="title">Musterlösung</span>
            <span className="actions">
              <button type="button" className="term-btn" onClick={() => setCode(ex.solution)}>in den Editor laden</button>
            </span>
          </div>
          <pre>{highlight(ex.solution.replace(/\n$/, ''))}</pre>
        </div>
      )}
    </>
  );
}
