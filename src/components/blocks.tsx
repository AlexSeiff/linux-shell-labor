import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import type { Block, Color, FsNode } from '../content/types';
import { Md, MdInline } from '../lib/markdown';
import { highlight } from '../lib/highlight';
import { createShell } from '../lib/grading';
import { Diagram } from './diagrams';
import { Terminal } from './Terminal';
import { ExerciseView } from './exercises/ExerciseView';

export const COLOR: Record<Color, string> = {
  purple: 'var(--c-purple)',
  gray: 'var(--c-gray)',
  orange: 'var(--c-orange)',
  blue: 'var(--c-blue)',
  green: 'var(--c-green)',
  teal: 'var(--c-teal)',
  red: 'var(--c-red)',
  pink: 'var(--c-pink)',
};

const CALLOUT_ICON = { tip: '💡', warn: '⚠️', info: 'ℹ️', danger: '⛔' } as const;

export function TermFrame({ title, children, actions }: { title?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="term">
      <div className="term-bar">
        <span className="dots"><i /><i /><i /></span>
        {title && <span className="title">{title}</span>}
        <span className="actions">{actions}</span>
      </div>
      {children}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="term-btn"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        });
      }}
    >
      {done ? 'kopiert ✓' : 'kopieren'}
    </button>
  );
}

function CodeBlock({ title, code }: { title?: string; code: string }) {
  return (
    <TermFrame title={title ?? 'bash'} actions={<CopyButton text={code} />}>
      <pre>{highlight(code)}</pre>
    </TermFrame>
  );
}

function useInView<T extends HTMLElement>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setSeen(true), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

function TerminalDemo({ title, steps }: { title?: string; steps: { cmd: string; out?: string }[] }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const [run, setRun] = useState(0);
  const [pos, setPos] = useState({ step: 0, chars: 0, showOut: false });

  useEffect(() => {
    if (!inView) return;
    setPos({ step: 0, chars: 0, showOut: false });
    let step = 0;
    let chars = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const s = steps[step];
      if (!s) return;
      if (chars < s.cmd.length) {
        chars++;
        setPos({ step, chars, showOut: false });
        timer = setTimeout(tick, 28 + Math.random() * 40);
      } else {
        setPos({ step, chars, showOut: true });
        step++;
        chars = 0;
        timer = setTimeout(tick, 700);
      }
    };
    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [inView, run, steps]);

  return (
    <div ref={ref}>
      <TermFrame
        title={title ?? 'Terminal'}
        actions={
          <button type="button" className="term-btn" onClick={() => setRun((r) => r + 1)}>
            ↻ nochmal
          </button>
        }
      >
        <pre style={{ minHeight: 80 }}>
          {steps.slice(0, pos.step + 1).map((s, i) => {
            const isCur = i === pos.step;
            const cmd = isCur ? s.cmd.slice(0, pos.chars) : s.cmd;
            const showOut = !isCur || pos.showOut;
            return (
              <div key={i}>
                <span className="shell-prompt">$</span> {highlight(cmd)}
                {isCur && !pos.showOut && <span className="cursor" />}
                {showOut && s.out && <div>{s.out.replace(/\n$/, '')}</div>}
              </div>
            );
          })}
        </pre>
      </TermFrame>
    </div>
  );
}

function Flow({ steps }: { steps: { icon: string; title: string; text?: string }[] }) {
  return (
    <div className="flow">
      {steps.map((s, i) => (
        <div className="flow-step" key={i} style={{ animationDelay: `${i * 0.12}s` }}>
          <div className="dot">
            {s.icon}
            <span className="num">{i + 1}</span>
          </div>
          <b>{s.title}</b>
          {s.text && <small><MdInline text={s.text} /></small>}
        </div>
      ))}
    </div>
  );
}

function Anatomy({ title, lines, parts }: { title?: string; lines?: boolean; parts: { label: string; color: Color; code: string; note: string }[] }) {
  const [hot, setHot] = useState<number | null>(null);
  return (
    <div className="anatomy">
      {title && (
        <div className="term-bar">
          <span className="dots"><i /><i /><i /></span>
          <span className="title">{title}</span>
        </div>
      )}
      <div className="anatomy-code">
        {parts.map((p, i) => {
          const c = COLOR[p.color];
          const style: CSSProperties = {
            background: `color-mix(in srgb, ${c} ${hot === i ? 45 : 22}%, transparent)`,
            boxShadow: `inset 0 -2px 0 ${c}`,
          };
          return (
            <Fragment key={i}>
              <span className="anatomy-part" style={style} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)}>
                {p.code.replace(/\n$/, '')}
              </span>
              {(lines || p.code.endsWith('\n')) && i < parts.length - 1 ? '\n' : ''}
            </Fragment>
          );
        })}
      </div>
      <div className="anatomy-legend">
        {parts.map((p, i) => (
          <div key={i} className={`legend-item${hot === i ? ' hot' : ''}`} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)}>
            <span className="sw" style={{ background: COLOR[p.color] }} />
            <div>
              <b>{p.label}</b>
              <span><MdInline text={p.note} /></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Trace({ title, code, steps }: { title?: string; code: string; steps: { line: number; note: string; vars?: Record<string, string>; out?: string }[] }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const lines = code.replace(/\n$/, '').split('\n');
  const step = steps[i];
  const prevVars = i > 0 ? steps[i - 1]?.vars ?? {} : {};
  const codeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setI((x) => x + 1), 1500);
    return () => clearTimeout(t);
  }, [playing, i, steps.length]);

  useEffect(() => {
    const el = codeRef.current?.querySelector('.cur') as HTMLElement | null;
    if (el && codeRef.current) {
      const box = codeRef.current;
      if (el.offsetTop < box.scrollTop || el.offsetTop > box.scrollTop + box.clientHeight - 30) box.scrollTop = el.offsetTop - 40;
    }
  }, [i]);

  if (!step) return null;
  const vars = step.vars ?? {};
  return (
    <div className="trace">
      <div className="trace-head">
        <span className="badge">Schritt für Schritt</span>
        <span className="t">{title ?? 'Ablauf verfolgen'}</span>
      </div>
      <div className="trace-grid">
        <div className="trace-code" ref={codeRef}>
          {lines.map((l, n) => (
            <div key={n} className={`trace-line${step.line === n + 1 ? ' cur' : ''}`}>
              <span className="ln">{n + 1}</span>
              <span>{highlight(l) }{l === '' ? ' ' : ''}</span>
            </div>
          ))}
        </div>
        <div className="trace-state">
          <div className="trace-note" aria-live="polite">
            <Md text={step.note} />
          </div>
          <div className="trace-vars">
            <div className="trace-label">Variablen</div>
            <div className="var-chips">
              {Object.keys(vars).length === 0 && <span style={{ color: 'var(--muted)', fontSize: 14 }}>noch keine</span>}
              {Object.entries(vars).map(([k, v]) => (
                <span key={k} className={`var-chip${prevVars[k] !== v ? ' changed' : ''}`}>
                  <span className="k">{k}</span>
                  <span className="v">{v === '' ? '""' : v}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="trace-out">
            <div className="trace-label">Ausgabe</div>
            <pre>{step.out ?? ''}</pre>
          </div>
        </div>
      </div>
      <div className="trace-controls">
        <button type="button" className="btn small" onClick={() => { setPlaying(false); setI(0); }} disabled={i === 0} aria-label="Zum Anfang">⏮</button>
        <button type="button" className="btn small" onClick={() => { setPlaying(false); setI((x) => Math.max(0, x - 1)); }} disabled={i === 0}>◀ zurück</button>
        <button type="button" className="btn small primary" onClick={() => { setPlaying(false); setI((x) => Math.min(steps.length - 1, x + 1)); }} disabled={i === steps.length - 1}>weiter ▶</button>
        <button type="button" className="btn small ghost" onClick={() => { if (i >= steps.length - 1) setI(0); setPlaying((p) => !p); }}>
          {playing ? '⏸ Pause' : '⏵ abspielen'}
        </button>
        <div className="step-dots">
          {steps.map((_, n) => (
            <button key={n} type="button" className={n <= i ? 'on' : ''} onClick={() => { setPlaying(false); setI(n); }} aria-label={`Schritt ${n + 1}`} />
          ))}
        </div>
        <span className="pos">{i + 1} / {steps.length}</span>
      </div>
    </div>
  );
}

function Pipeline({ input, stages }: { input?: { label: string; text: string }; stages: { cmd: string; note: string; out: string }[] }) {
  const [shown, setShown] = useState(stages.length);
  return (
    <div>
      <div className="pipeline">
        {input && (
          <>
            <div className="pipe-stage">
              <div className="pipe-cmd input">
                📄 {input.label}
                <small>Eingabedaten</small>
              </div>
              <div className="pipe-out">{input.text.replace(/\n$/, '')}</div>
            </div>
            <div className="pipe-arrow"><div><span>↓</span></div><div /></div>
          </>
        )}
        {stages.map((s, i) => (
          <div key={i}>
            {i > 0 && (
              <div className="pipe-arrow">
                <div><span>|</span></div>
                <div />
              </div>
            )}
            <div className={`pipe-stage${i >= shown ? ' hidden' : ''}`}>
              <div className="pipe-cmd">
                {s.cmd}
                <small><MdInline text={s.note} /></small>
              </div>
              <div className="pipe-out">{i < shown ? s.out.replace(/\n$/, '') || ' ' : '…'}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="pipe-controls">
        <button type="button" className="btn small" onClick={() => setShown(1)}>⏮ von vorn</button>
        <button type="button" className="btn small primary" onClick={() => setShown((s) => Math.min(stages.length, s + 1))} disabled={shown >= stages.length}>
          nächste Stufe ▶
        </button>
      </div>
    </div>
  );
}

function FsRows({ node, prefix, isLast, isRoot, highlightSet, path }: { node: FsNode; prefix: string; isLast: boolean; isRoot: boolean; highlightSet: Set<string>; path: string }) {
  const isDir = node.children !== undefined;
  const full = isRoot ? node.name : path.endsWith('/') ? path + node.name : `${path}/${node.name}`;
  const hl = highlightSet.has(node.name) || highlightSet.has(full);
  return (
    <>
      <div className={`fs-row${hl ? ' hl' : ''}`}>
        <span className="guide">{isRoot ? '' : prefix + (isLast ? '└── ' : '├── ')}</span>
        <span className={`name ${isDir ? 'dir' : ''}`}>
          {isDir ? '📁 ' : '📄 '}
          {node.name}
          {isDir && !isRoot && node.name !== '/' ? '/' : ''}
        </span>
        {node.note && <span className="note">← {node.note}</span>}
      </div>
      {node.children?.map((c, i) => (
        <FsRows
          key={c.name + i}
          node={c}
          prefix={isRoot ? '' : prefix + (isLast ? '    ' : '│   ')}
          isLast={i === node.children!.length - 1}
          isRoot={false}
          highlightSet={highlightSet}
          path={full}
        />
      ))}
    </>
  );
}

function FsTree({ title, root, highlight: hl }: { title?: string; root: FsNode; highlight?: string[] }) {
  const set = useMemo(() => new Set(hl ?? []), [hl]);
  return (
    <div className="fstree">
      {title && <div className="title">{title}</div>}
      <FsRows node={root} prefix="" isLast isRoot highlightSet={set} path="" />
    </div>
  );
}

function Playground({ title, md, setup, suggestions }: Extract<Block, { type: 'playground' }>) {
  const [shell, setShell] = useState(() => createShell(setup));
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', border: 'none', background: 'transparent' }}>
      {(title || md) && (
        <div style={{ marginBottom: 10 }}>
          {title && <h4 style={{ margin: '0 0 4px', fontSize: 16 }}>🧪 {title}</h4>}
          {md && <Md text={md} />}
        </div>
      )}
      <Terminal
        shell={shell}
        title="Ausprobieren · Übungs-Shell"
        suggestions={suggestions}
        intro="Simuliertes Dateisystem. help zeigt die verfügbaren Befehle."
        actions={
          <button type="button" className="term-btn" onClick={() => setShell(createShell(setup))}>
            ↺ zurücksetzen
          </button>
        }
      />
    </div>
  );
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'text':
      return <Md text={block.md} className="text-block" />;
    case 'heading':
      return <h2 className="block-heading">{block.text}</h2>;
    case 'callout':
      return (
        <div className={`callout ${block.tone}`}>
          <div className="ci">{CALLOUT_ICON[block.tone]}</div>
          <div>
            {block.title && <div className="ct">{block.title}</div>}
            <Md text={block.md} />
          </div>
        </div>
      );
    case 'code':
      return <CodeBlock title={block.title} code={block.code} />;
    case 'terminalDemo':
      return <TerminalDemo title={block.title} steps={block.steps} />;
    case 'flow':
      return <Flow steps={block.steps} />;
    case 'cards':
      return (
        <div className={`cards c${block.columns ?? Math.min(3, block.items.length)}`}>
          {block.items.map((it, i) => (
            <div key={i} className={`card${it.tone ? ` tone-${it.tone}` : ''}`}>
              {it.icon && <div className="icon">{it.icon}</div>}
              <h4>{it.title}</h4>
              <Md text={it.md} />
            </div>
          ))}
        </div>
      );
    case 'compare':
      return (
        <div className="compare">
          {block.items.map((it, i) => (
            <div key={i} className={`cmp ${it.tone}`}>
              <div className="cmp-head">
                <span className="mark">{it.tone === 'ok' ? '✓' : it.tone === 'err' ? '✗' : it.tone === 'warn' ? '!' : 'i'}</span>
                {it.label}
              </div>
              {it.code && <pre>{highlight(it.code)}</pre>}
              <Md text={it.md} />
            </div>
          ))}
        </div>
      );
    case 'anatomy':
      return <Anatomy title={block.title} lines={block.lines} parts={block.parts} />;
    case 'table':
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>{block.head.map((h, i) => <th key={i}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j}><MdInline text={c} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'trace':
      return <Trace title={block.title} code={block.code} steps={block.steps} />;
    case 'pipeline':
      return <Pipeline input={block.input} stages={block.stages} />;
    case 'fsTree':
      return <FsTree title={block.title} root={block.root} highlight={block.highlight} />;
    case 'diagram':
      return <Diagram name={block.name} caption={block.caption} />;
    case 'playground':
      return <Playground {...block} />;
    case 'exercise':
      return <ExerciseView exercise={block.exercise} />;
  }
}
