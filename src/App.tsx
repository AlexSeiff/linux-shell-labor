import { useEffect, useState } from 'react';
import { href, useRoute } from './lib/router';
import { levelFor, useProgress, xpFor } from './lib/progress';
import { allExercises } from './content';
import { Home } from './pages/Home';
import { UnitPage } from './pages/UnitPage';
import { Lab } from './pages/Lab';
import { Cheatsheet } from './pages/Cheatsheet';

function Toast() {
  const [msg, setMsg] = useState<{ amount: number; text: string; key: number } | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ amount: number; text: string }>).detail;
      setMsg({ ...d, key: Date.now() });
    };
    addEventListener('xp', on);
    return () => removeEventListener('xp', on);
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  if (!msg) return null;
  return (
    <div className="toast" key={msg.key} role="status">
      <span className="plus">+{msg.amount} XP</span>
      {msg.text}
    </div>
  );
}

export function App() {
  const route = useRoute();
  const p = useProgress();
  const xp = allExercises.filter((e) => p.solved[e.id]).reduce((s, e) => s + xpFor(e), 0);
  const lvl = levelFor(xp);

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">
          <span className="brand-mark">$_</span> Shell-Labor
        </a>
        <nav className="topnav" aria-label="Hauptnavigation">
          <a href="#/" className={route.page === 'home' || route.page === 'unit' ? 'active' : ''}>
            Lernen
          </a>
          <a href={href({ page: 'lab' })} className={route.page === 'lab' ? 'active' : ''}>
            Labor
          </a>
          <a href={href({ page: 'cheatsheet' })} className={route.page === 'cheatsheet' ? 'active' : ''}>
            Spickzettel
          </a>
        </nav>
        <div className="xp-pill" title={`${lvl.current} von ${lvl.next} XP bis zum nächsten Level`}>
          <span>
            Lv <b>{lvl.level}</b> · {lvl.title}
          </span>
          <span className="xp-bar">
            <i style={{ width: `${(lvl.current / lvl.next) * 100}%` }} />
          </span>
          <b>{xp} XP</b>
        </div>
      </header>
      {route.page === 'home' && <Home />}
      {route.page === 'unit' && <UnitPage unitId={route.unitId} lesson={route.lesson} />}
      {route.page === 'lab' && <Lab />}
      {route.page === 'cheatsheet' && <Cheatsheet />}
      <Toast />
    </>
  );
}
