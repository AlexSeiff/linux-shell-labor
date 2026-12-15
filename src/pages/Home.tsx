import { units, unitExercises } from '../content';
import { href } from '../lib/router';
import { isPractical, levelFor, progress, useProgress, xpFor } from '../lib/progress';
import { COLOR } from '../components/blocks';
import type { CSSProperties } from 'react';

export function Home() {
  const p = useProgress();
  const all = units.flatMap(unitExercises);
  const solved = all.filter((e) => p.solved[e.id]);
  const xp = solved.reduce((s, e) => s + xpFor(e), 0);
  const practicalTotal = all.filter(isPractical).length;
  const practicalSolved = solved.filter(isPractical).length;
  const lvl = levelFor(xp);

  const resume = p.last && units.find((u) => u.id === p.last!.unitId)
    ? href({ page: 'unit', unitId: p.last.unitId, lesson: p.last.lesson })
    : units[0] ? href({ page: 'unit', unitId: units[0].id, lesson: 0 }) : '#/';

  return (
    <main className="page">
      <section className="hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="prompt-line">lernende@linux-labor:~$ ./los.sh <span className="cursor" /></div>
          <h1>Shell-Labor</h1>
          <p>Linux-Skripte verstehen und schreiben – Schritt für Schritt, mit Grafiken, Ablaufverfolgung und einer Übungs-Shell direkt im Browser.</p>
          <div className="hero-actions">
            <a className="btn on-dark" href={resume}>{p.last ? '▶ Weiterlernen' : '▶ Jetzt starten'}</a>
            <a className="btn on-dark-ghost" href={href({ page: 'lab' })}>⌨️ Freies Labor</a>
          </div>
        </div>
        <div className="hero-stats">
          <div className="stat">
            <div className="n">{solved.length}<span style={{ fontSize: 16, color: '#8c91a6' }}>/{all.length}</span></div>
            <div className="l">Übungen gelöst</div>
          </div>
          <div className="stat">
            <div className="n">{practicalSolved}<span style={{ fontSize: 16, color: '#8c91a6' }}>/{practicalTotal}</span></div>
            <div className="l">Praxisaufgaben</div>
          </div>
          <div className="stat">
            <div className="n">{xp}</div>
            <div className="l">XP gesammelt</div>
          </div>
          <div className="stat">
            <div className="n">Lv {lvl.level}</div>
            <div className="l">{lvl.title}</div>
          </div>
        </div>
      </section>

      <div className="section-title">
        <h2>Lerneinheiten</h2>
        <span>{units.length} Einheiten · aufeinander aufbauend</span>
      </div>
      <div className="unit-grid">
        {units.map((u) => {
          const ex = unitExercises(u);
          const done = ex.filter((e) => p.solved[e.id]).length;
          const pct = ex.length ? Math.round((done / ex.length) * 100) : 0;
          const practical = ex.filter(isPractical).length;
          return (
            <a key={u.id} className="unit-card" href={href({ page: 'unit', unitId: u.id, lesson: 0 })} style={{ '--c': COLOR[u.color] } as CSSProperties}>
              {pct === 100 && <span className="badge-done">✓ abgeschlossen</span>}
              <div className="top">
                <div className="unit-icon">{u.icon}</div>
                <div>
                  <div className="unit-num">Einheit {u.number}</div>
                  <h3>{u.title}</h3>
                </div>
              </div>
              <p>{u.subtitle}</p>
              <div className="unit-meta">
                <span>⏱ {u.minutes} Min.</span>
                <span>📚 {u.lessons.length} Lektionen</span>
                <span>⌨️ {practical} Praxis</span>
              </div>
              <div className="progress-track" aria-label={`${pct} Prozent erledigt`}>
                <i style={{ width: `${pct}%` }} />
              </div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>{done} von {ex.length} Übungen gelöst</div>
            </a>
          );
        })}
      </div>

      <div className="section-title">
        <h2>Werkzeuge</h2>
      </div>
      <div className="tool-grid">
        <a className="tool-card" href={href({ page: 'lab' })}>
          <div className="unit-icon">$_</div>
          <div>
            <h3>Freies Labor</h3>
            <p>Terminal und Skript-Editor zum Experimentieren.</p>
          </div>
        </a>
        <a className="tool-card" href={href({ page: 'cheatsheet' })}>
          <div className="unit-icon">≡</div>
          <div>
            <h3>Spickzettel</h3>
            <p>Alle wichtigen Befehle und Syntax zum Nachschlagen.</p>
          </div>
        </a>
      </div>

      <div className="section-title">
        <h2>Fortschritt</h2>
        <span>wird nur in diesem Browser gespeichert</span>
      </div>
      <div className="progress-tools">
        <button
          type="button"
          className="btn"
          onClick={() => {
            const blob = new Blob([progress.exportJson()], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'shell-labor-fortschritt.json';
            a.click();
            URL.revokeObjectURL(a.href);
          }}
        >
          ⬇ Exportieren
        </button>
        <label className="btn">
          ⬆ Importieren
          <input
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              if (!progress.importJson(await file.text())) alert('Die Datei enthält keinen gültigen Shell-Labor-Fortschritt.');
            }}
          />
        </label>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            if (confirm('Gelöste Übungen, XP und gespeicherte Skript-Entwürfe werden gelöscht. Das lässt sich nicht rückgängig machen.')) progress.reset();
          }}
        >
          Zurücksetzen
        </button>
      </div>
    </main>
  );
}
