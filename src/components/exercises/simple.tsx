import { useMemo, useState, type DragEvent } from 'react';
import { MdInline } from '../../lib/markdown';
import { highlight } from '../../lib/highlight';
import { checkGap, normalizeOutput, parseFill, shuffle } from '../../lib/grading';
import type { KindProps } from './ExerciseView';

type Fb = { tone: 'ok' | 'err' | 'warn'; text: string } | null;

export function Feedback({ fb }: { fb: Fb }) {
  if (!fb) return null;
  const icon = fb.tone === 'ok' ? '🎉' : fb.tone === 'err' ? '✗' : '⚠️';
  return (
    <div className={`feedback ${fb.tone} ${fb.tone === 'ok' ? 'pop' : 'shake'}`} role="status">
      <span className="fi">{icon}</span>
      <span><MdInline text={fb.text} /></span>
    </div>
  );
}

const LETTERS = 'ABCDEFGHIJ';
const PRAISE = ['Richtig!', 'Genau so!', 'Stimmt!', 'Sehr gut!', 'Treffer!'];
const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)]!;

// ---------- Quiz ----------

export function QuizExercise({ ex, solved, showSolution, onSolved }: KindProps<'quiz'>) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const finished = right || showSolution || solved;
  return (
    <>
      <div className="options">
        {ex.options.map((o, i) => {
          const isRight = i === ex.answer && finished;
          const cls = isRight ? 'right' : wrong.includes(i) ? 'wrong' : '';
          return (
            <button
              key={i}
              type="button"
              className={`option ${cls}`}
              disabled={finished || wrong.includes(i)}
              onClick={() => {
                if (i === ex.answer) {
                  setRight(true);
                  onSolved();
                } else setWrong((w) => [...w, i]);
              }}
            >
              <span className="key">{LETTERS[i]}</span>
              <span><MdInline text={o} /></span>
            </button>
          );
        })}
      </div>
      {right && <Feedback fb={{ tone: 'ok', text: praise() }} />}
      {!right && wrong.length > 0 && !showSolution && <Feedback fb={{ tone: 'err', text: 'Nicht ganz – versuch es noch einmal.' }} />}
    </>
  );
}

// ---------- Mehrfachauswahl ----------

export function MultiExercise({ ex, solved, showSolution, onSolved }: KindProps<'multi'>) {
  const [sel, setSel] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [fb, setFb] = useState<Fb>(null);
  const finished = showSolution || (solved && checked);
  const showAll = showSolution;
  return (
    <>
      <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>Mehrere Antworten können richtig sein.</p>
      <div className="options">
        {ex.options.map((o, i) => {
          const on = sel.includes(i);
          const isAns = ex.answers.includes(i);
          let cls = on ? 'selected' : '';
          if (showAll) cls = isAns ? 'right' : '';
          else if (checked) cls = on ? (isAns ? 'right' : 'wrong') : '';
          return (
            <button
              key={i}
              type="button"
              className={`option ${cls}`}
              disabled={finished}
              aria-pressed={on}
              onClick={() => {
                setChecked(false);
                setFb(null);
                setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
              }}
            >
              <span className="key">{on ? '✓' : LETTERS[i]}</span>
              <span><MdInline text={o} /></span>
            </button>
          );
        })}
      </div>
      {!finished && (
        <div className="ex-actions">
          <button
            type="button"
            className="btn primary"
            disabled={sel.length === 0}
            onClick={() => {
              setChecked(true);
              const ok = sel.length === ex.answers.length && sel.every((s) => ex.answers.includes(s));
              if (ok) {
                setFb({ tone: 'ok', text: praise() });
                onSolved();
              } else {
                const missing = ex.answers.filter((a) => !sel.includes(a)).length;
                const extra = sel.filter((s) => !ex.answers.includes(s)).length;
                setFb({ tone: 'err', text: `${extra ? `${extra} falsch markiert` : ''}${extra && missing ? ', ' : ''}${missing ? `${missing} richtige fehlen noch` : ''}.` });
              }
            }}
          >
            Prüfen
          </button>
        </div>
      )}
      <Feedback fb={fb} />
    </>
  );
}

// ---------- Lückentext ----------

export function FillExercise({ ex, solved, showSolution, onSolved }: KindProps<'fill'>) {
  const segs = useMemo(() => parseFill(ex.code), [ex.code]);
  const gapCount = segs.filter((s) => 'answers' in s).length;
  const [vals, setVals] = useState<string[]>(() => Array(gapCount).fill(''));
  const [result, setResult] = useState<boolean[] | null>(null);
  const [fb, setFb] = useState<Fb>(null);
  const finished = showSolution || (solved && result?.every(Boolean));

  const check = () => {
    const r = segs.flatMap((s) => ('answers' in s ? [checkGap(s.answers, vals[s.index] ?? '')] : []));
    setResult(r);
    if (r.every(Boolean)) {
      setFb({ tone: 'ok', text: praise() });
      onSolved();
    } else setFb({ tone: 'err', text: `${r.filter((x) => !x).length} von ${r.length} Lücken stimmen noch nicht.` });
  };

  return (
    <>
      <div className="fill-code">
        {segs.map((s, i) => {
          if ('text' in s) return <span key={i}>{highlight(s.text)}</span>;
          const v = showSolution ? s.answers[0]! : vals[s.index] ?? '';
          const state = showSolution ? 'right' : result ? (result[s.index] ? 'right' : 'wrong') : '';
          const width = Math.max(3, ...s.answers.map((a) => a.length), v.length) + 1;
          return (
            <input
              key={i}
              className={`gap ${state}`}
              style={{ width: `${width}ch` }}
              value={v}
              disabled={Boolean(finished)}
              aria-label={`Lücke ${s.index + 1}`}
              spellCheck={false}
              autoCapitalize="off"
              onChange={(e) => {
                const next = [...vals];
                next[s.index] = e.target.value;
                setVals(next);
                setResult(null);
                setFb(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && check()}
            />
          );
        })}
      </div>
      {!finished && (
        <div className="ex-actions">
          <button type="button" className="btn primary" onClick={check} disabled={vals.every((v) => !v.trim())}>
            Prüfen
          </button>
        </div>
      )}
      <Feedback fb={fb} />
    </>
  );
}

// ---------- Reihenfolge ----------

export function OrderExercise({ ex, solved, showSolution, onSolved }: KindProps<'order'>) {
  const initial = useMemo(() => {
    let s = shuffle(ex.lines.map((text, i) => ({ text, id: i })), ex.id);
    if (s.every((x, i) => x.text === ex.lines[i])) s = [...s.slice(1), s[0]!];
    return s;
  }, [ex.id, ex.lines]);
  const [items, setItems] = useState(initial);
  const [result, setResult] = useState<boolean[] | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [fb, setFb] = useState<Fb>(null);
  const shown = showSolution ? ex.lines.map((text, id) => ({ text, id })) : items;
  const finished = showSolution || (solved && result?.every(Boolean));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it!);
    setItems(next);
    setResult(null);
    setFb(null);
  };

  const check = () => {
    const r = items.map((it, i) => it.text === ex.lines[i]);
    setResult(r);
    if (r.every(Boolean)) {
      setFb({ tone: 'ok', text: praise() });
      onSolved();
    } else setFb({ tone: 'err', text: `${r.filter(Boolean).length} von ${r.length} Zeilen stehen an der richtigen Stelle.` });
  };

  return (
    <>
      <ol className="order-list">
        {shown.map((it, i) => (
          <li
            key={it.id}
            className={`order-item${drag === i ? ' dragging' : ''}${over === i && drag !== i ? ' over' : ''}${showSolution ? ' right' : result ? (result[i] ? ' right' : ' wrong') : ''}`}
            draggable={!finished}
            onDragStart={(e: DragEvent) => {
              setDrag(i);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(i);
            }}
            onDragEnd={() => {
              setDrag(null);
              setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (drag !== null) move(drag, i);
              setDrag(null);
              setOver(null);
            }}
          >
            <span className="grip" aria-hidden>⋮⋮</span>
            <code>{highlight(it.text) }{it.text === '' ? ' ' : ''}</code>
            {!finished && (
              <span className="mv">
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="nach oben">▲</button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label="nach unten">▼</button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {!finished && (
        <div className="ex-actions">
          <button type="button" className="btn primary" onClick={check}>Prüfen</button>
          <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>Ziehen oder mit ▲▼ verschieben</span>
        </div>
      )}
      <Feedback fb={fb} />
    </>
  );
}

// ---------- Ausgabe vorhersagen ----------

export function PredictExercise({ ex, solved, showSolution, onSolved }: KindProps<'predict'>) {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState<null | boolean>(null);
  const [wrongOpts, setWrongOpts] = useState<number[]>([]);
  const expected = normalizeOutput(ex.expected);
  const finished = showSolution || (solved && checked === true);

  const header = (
    <>
      <div className="term">
        <div className="term-bar">
          <span className="dots"><i /><i /><i /></span>
          <span className="title">{ex.args?.length ? `bash skript.sh ${ex.args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}` : 'skript.sh'}</span>
        </div>
        <pre>{highlight(ex.code.replace(/\n$/, ''))}</pre>
      </div>
      {ex.stdin !== undefined && <div className="args-line">Eingabe (stdin): {JSON.stringify(ex.stdin)}</div>}
    </>
  );

  if (ex.options) {
    const answer = ex.options.findIndex((o) => normalizeOutput(o) === expected);
    return (
      <>
        {header}
        <div className="options">
          {ex.options.map((o, i) => {
            const isRight = i === answer && (finished || checked);
            return (
              <button
                key={i}
                type="button"
                className={`option ${isRight ? 'right' : wrongOpts.includes(i) ? 'wrong' : ''}`}
                disabled={Boolean(finished) || Boolean(checked) || wrongOpts.includes(i)}
                onClick={() => {
                  if (i === answer) {
                    setChecked(true);
                    onSolved();
                  } else setWrongOpts((w) => [...w, i]);
                }}
              >
                <span className="key">{LETTERS[i]}</span>
                <pre style={{ margin: 0, font: '14px/1.5 var(--mono)', whiteSpace: 'pre-wrap' }}>{o === '' ? '(keine Ausgabe)' : o}</pre>
              </button>
            );
          })}
        </div>
        {checked && <Feedback fb={{ tone: 'ok', text: praise() }} />}
        {!checked && wrongOpts.length > 0 && !showSolution && <Feedback fb={{ tone: 'err', text: 'Nicht ganz. Geh den Code Zeile für Zeile durch.' }} />}
      </>
    );
  }

  return (
    <>
      {header}
      {!finished && (
        <>
          <label style={{ fontSize: 14, fontWeight: 600 }} htmlFor={`${ex.id}-in`}>Deine Vorhersage der Ausgabe:</label>
          <textarea
            id={`${ex.id}-in`}
            className="predict-input"
            value={text}
            spellCheck={false}
            onChange={(e) => {
              setText(e.target.value);
              setChecked(null);
            }}
            placeholder="Schreibe hier genau das, was im Terminal erscheint …"
          />
          <div className="ex-actions">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                const ok = normalizeOutput(text) === expected;
                setChecked(ok);
                if (ok) onSolved();
              }}
            >
              Prüfen
            </button>
          </div>
        </>
      )}
      {checked === false && !showSolution && (
        <>
          <Feedback fb={{ tone: 'err', text: 'Die Ausgabe sieht anders aus. Achte auf jede Zeile und jedes Leerzeichen.' }} />
        </>
      )}
      {(finished || checked) && (
        <div className="out-compare">
          {text && (
            <div>
              <div className="lbl">Deine Vorhersage</div>
              <pre>{text}</pre>
            </div>
          )}
          <div>
            <div className="lbl">Tatsächliche Ausgabe</div>
            <pre>{expected || '(keine Ausgabe)'}</pre>
          </div>
        </div>
      )}
      {checked === true && <Feedback fb={{ tone: 'ok', text: praise() }} />}
    </>
  );
}

// ---------- Zuordnen ----------

export function MatchExercise({ ex, solved, showSolution, onSolved }: KindProps<'match'>) {
  const rights = useMemo(() => shuffle(ex.pairs.map((p) => p.right), ex.id + 'r'), [ex.id, ex.pairs]);
  const [sel, setSel] = useState<string[]>(() => ex.pairs.map(() => ''));
  const [result, setResult] = useState<boolean[] | null>(null);
  const [fb, setFb] = useState<Fb>(null);
  const finished = showSolution || (solved && result?.every(Boolean));

  return (
    <>
      <div className="match-grid">
        {ex.pairs.map((p, i) => {
          const val = showSolution ? p.right : sel[i]!;
          const state = showSolution ? 'right' : result ? (result[i] ? 'right' : 'wrong') : '';
          return (
            <div className="match-row" key={i}>
              <div className="match-left"><MdInline text={p.left} /></div>
              <div className="arrow">→</div>
              <select
                className={state}
                value={val}
                disabled={Boolean(finished)}
                aria-label={`Zuordnung für ${p.left}`}
                onChange={(e) => {
                  const next = [...sel];
                  next[i] = e.target.value;
                  setSel(next);
                  setResult(null);
                  setFb(null);
                }}
              >
                <option value="">– auswählen –</option>
                {rights.map((r) => (
                  <option key={r} value={r}>{r.replace(/`/g, '')}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
      {!finished && (
        <div className="ex-actions">
          <button
            type="button"
            className="btn primary"
            disabled={sel.some((s) => !s)}
            onClick={() => {
              const r = ex.pairs.map((p, i) => p.right === sel[i]);
              setResult(r);
              if (r.every(Boolean)) {
                setFb({ tone: 'ok', text: praise() });
                onSolved();
              } else setFb({ tone: 'err', text: `${r.filter(Boolean).length} von ${r.length} Zuordnungen stimmen.` });
            }}
          >
            Prüfen
          </button>
        </div>
      )}
      <Feedback fb={fb} />
    </>
  );
}

// ---------- Fehler finden ----------

export function BugExercise({ ex, solved, showSolution, onSolved }: KindProps<'bug'>) {
  const lines = ex.code.replace(/\n$/, '').split('\n');
  const [sel, setSel] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [fb, setFb] = useState<Fb>(null);
  const ok = sel.length === ex.bugLines.length && sel.every((s) => ex.bugLines.includes(s));
  const finished = showSolution || (solved && checked && ok);

  return (
    <>
      <div className="bug-code" role="group" aria-label="Code – fehlerhafte Zeilen anklicken">
        {lines.map((l, i) => {
          const n = i + 1;
          const on = sel.includes(n);
          const isBug = ex.bugLines.includes(n);
          let cls = on ? 'sel' : '';
          if (showSolution) cls = isBug ? 'right' : '';
          else if (checked) cls = on ? (isBug ? 'right' : 'wrong') : '';
          return (
            <button
              key={i}
              type="button"
              className={`bug-line ${cls}`}
              disabled={Boolean(finished)}
              aria-pressed={on}
              onClick={() => {
                setChecked(false);
                setFb(null);
                setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));
              }}
            >
              <span className="ln">{n}</span>
              <span>{highlight(l)}{l === '' ? ' ' : ''}</span>
            </button>
          );
        })}
      </div>
      {!finished && (
        <div className="ex-actions">
          <button
            type="button"
            className="btn primary"
            disabled={sel.length === 0}
            onClick={() => {
              setChecked(true);
              if (ok) {
                setFb({ tone: 'ok', text: `${praise()} ${ex.bugLines.length > 1 ? 'Alle Fehler gefunden.' : 'Fehler gefunden.'}` });
                onSolved();
              } else {
                const found = sel.filter((s) => ex.bugLines.includes(s)).length;
                setFb({ tone: 'err', text: `${found} von ${ex.bugLines.length} fehlerhaften Zeilen gefunden${sel.length > found ? `, ${sel.length - found} Zeile(n) sind eigentlich in Ordnung` : ''}.` });
              }
            }}
          >
            Prüfen
          </button>
          <span style={{ fontSize: 13.5, color: 'var(--muted)' }}>
            Klicke {ex.bugLines.length > 1 ? `die ${ex.bugLines.length} fehlerhaften Zeilen` : 'die fehlerhafte Zeile'} an
          </span>
        </div>
      )}
      <Feedback fb={fb} />
    </>
  );
}
