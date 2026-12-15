import { useEffect, useState, type CSSProperties } from 'react';
import { findUnit, lessonExercises, unitExercises } from '../content';
import { href } from '../lib/router';
import { progress, useProgress } from '../lib/progress';
import { BlockView, COLOR } from '../components/blocks';

export function UnitPage({ unitId, lesson }: { unitId: string; lesson: number }) {
  const unit = findUnit(unitId);
  const p = useProgress();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
    if (unit && unit.lessons[lesson]) progress.visit(unit.id, lesson);
  }, [unit, lesson]);

  if (!unit) {
    return (
      <div className="page">
        <h1>Einheit nicht gefunden</h1>
        <a href="#/">Zur Übersicht</a>
      </div>
    );
  }
  const current = unit.lessons[lesson] ?? unit.lessons[0]!;
  const idx = unit.lessons.indexOf(current);
  const all = unitExercises(unit);
  const done = all.filter((e) => p.solved[e.id]).length;
  const c = COLOR[unit.color];
  const prev = unit.lessons[idx - 1];
  const next = unit.lessons[idx + 1];

  return (
    <div className="unit-layout" style={{ '--c': c } as CSSProperties}>
      <aside className="unit-side">
        <a className="back" href="#/">← Alle Einheiten</a>
        <div className="side-head">
          <div className="unit-icon" style={{ '--c': c } as CSSProperties}>{unit.icon}</div>
          <div>
            <div className="unit-num" style={{ color: c }}>Einheit {unit.number}</div>
            <h2>{unit.title}</h2>
          </div>
        </div>
        <div className="progress-track"><i style={{ width: `${all.length ? (done / all.length) * 100 : 0}%`, background: c }} /></div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>{done} / {all.length} Übungen</div>
        <button type="button" className="btn small lesson-toggle" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>
          Lektionen {navOpen ? 'ausblenden' : 'anzeigen'} · {idx + 1}/{unit.lessons.length}
        </button>
        <ol className={`lesson-nav${navOpen ? ' is-open' : ''}`}>
          {unit.lessons.map((l, i) => {
            const ex = lessonExercises(unit, i);
            const d = ex.filter((e) => p.solved[e.id]).length;
            const state = ex.length && d === ex.length ? 'done' : d > 0 || p.visited[`${unit.id}:${i}`] ? 'part' : '';
            return (
              <li key={l.id}>
                <a className={i === idx ? 'active' : ''} href={href({ page: 'unit', unitId: unit.id, lesson: i })} aria-current={i === idx ? 'page' : undefined}>
                  <span className={`lesson-dot ${state}`}>{state === 'done' ? '✓' : i + 1}</span>
                  <span>{l.title}</span>
                  {ex.length > 0 && <span className="lesson-count">{d}/{ex.length}</span>}
                </a>
              </li>
            );
          })}
        </ol>
      </aside>

      <main>
        <header className="lesson-head">
          <div className="eyebrow" style={{ color: c }}>Einheit {unit.number} · Lektion {idx + 1} von {unit.lessons.length}</div>
          <h1>{current.title}</h1>
        </header>
        <div className="lesson-body" key={current.id}>
          {current.blocks.map((b, i) => (
            <BlockView key={`${current.id}-${i}`} block={b} />
          ))}
        </div>
        <nav className="lesson-pager" aria-label="Lektionen">
          {prev ? (
            <a href={href({ page: 'unit', unitId: unit.id, lesson: idx - 1 })}>
              <small>← vorherige Lektion</small>
              {prev.title}
            </a>
          ) : <span />}
          {next ? (
            <a className="next" href={href({ page: 'unit', unitId: unit.id, lesson: idx + 1 })}>
              <small>nächste Lektion →</small>
              {next.title}
            </a>
          ) : (
            <a className="next" href="#/">
              <small>Einheit geschafft →</small>
              Zur Übersicht
            </a>
          )}
        </nav>
      </main>
    </div>
  );
}
