import { useState } from 'react';
import type { Exercise } from '../../content/types';
import { Md } from '../../lib/markdown';
import { isPractical, progress, useProgress, xpFor } from '../../lib/progress';
import { BugExercise, FillExercise, MatchExercise, MultiExercise, OrderExercise, PredictExercise, QuizExercise } from './simple';
import { ScriptExercise, TerminalExercise } from './practical';

export interface KindProps<K extends Exercise['kind']> {
  ex: Extract<Exercise, { kind: K }>;
  /** Bereits gelöst (auch in früherer Sitzung) */
  solved: boolean;
  /** Lösung soll angezeigt werden */
  showSolution: boolean;
  onSolved: () => void;
}

const KIND_LABEL: Record<Exercise['kind'], { icon: string; label: string }> = {
  quiz: { icon: '❓', label: 'Quiz' },
  multi: { icon: '☑️', label: 'Mehrfachauswahl' },
  fill: { icon: '✏️', label: 'Lückentext' },
  order: { icon: '↕️', label: 'Reihenfolge' },
  predict: { icon: '🔮', label: 'Ausgabe vorhersagen' },
  match: { icon: '🔗', label: 'Zuordnen' },
  bug: { icon: '🐞', label: 'Fehler finden' },
  terminal: { icon: '⌨️', label: 'Terminal' },
  script: { icon: '📜', label: 'Skript schreiben' },
};

export function emitXp(amount: number, text: string) {
  window.dispatchEvent(new CustomEvent('xp', { detail: { amount, text } }));
}

export function ExerciseView({ exercise: ex }: { exercise: Exercise }) {
  const p = useProgress();
  const solved = Boolean(p.solved[ex.id]);
  const revealedBefore = Boolean(p.revealed[ex.id]);
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [justSolved, setJustSolved] = useState(false);
  const kind = KIND_LABEL[ex.kind];
  const practical = isPractical(ex);

  const onSolved = () => {
    if (!solved && !showSolution) {
      progress.markSolved(ex.id);
      emitXp(xpFor(ex), 'Übung gelöst!');
    }
    setJustSolved(true);
  };

  const reveal = () => {
    setShowSolution(true);
    if (!solved) progress.markRevealed(ex.id);
  };

  const totalHints = ex.hints?.length ?? 0;
  const done = solved || justSolved;

  const props = { solved: done, showSolution, onSolved };
  let body;
  switch (ex.kind) {
    case 'quiz': body = <QuizExercise ex={ex} {...props} />; break;
    case 'multi': body = <MultiExercise ex={ex} {...props} />; break;
    case 'fill': body = <FillExercise ex={ex} {...props} />; break;
    case 'order': body = <OrderExercise ex={ex} {...props} />; break;
    case 'predict': body = <PredictExercise ex={ex} {...props} />; break;
    case 'match': body = <MatchExercise ex={ex} {...props} />; break;
    case 'bug': body = <BugExercise ex={ex} {...props} />; break;
    case 'terminal': body = <TerminalExercise ex={ex} {...props} />; break;
    case 'script': body = <ScriptExercise ex={ex} {...props} />; break;
  }

  return (
    <section className={`exercise${solved ? ' solved' : ''}`} id={ex.id} aria-labelledby={`${ex.id}-t`}>
      <div className="ex-head">
        <span className={`ex-kind${practical ? ' practical' : ''}`}>
          {kind.icon} {kind.label}
        </span>
        <h3 id={`${ex.id}-t`}>{ex.title}</h3>
        {solved ? (
          <span className="ex-status ok">✓ gelöst</span>
        ) : revealedBefore ? (
          <span className="ex-status rev">Lösung angesehen</span>
        ) : (
          <span className="ex-status"><span className="xp">+{xpFor(ex)} XP</span></span>
        )}
      </div>
      <div className="ex-body">
        <Md text={ex.prompt} className="ex-prompt" />
        {body}
        {ex.hints?.slice(0, hints).map((h, i) => (
          <div className="hint-box" key={i}>
            <b>Tipp {i + 1}:</b> <Md text={h} />
          </div>
        ))}
        {(done || showSolution) && ex.explanation && (
          <div className="explain-box pop">
            <div className="lbl">Warum?</div>
            <Md text={ex.explanation} />
          </div>
        )}
        {!done && (
          <div className="ex-actions">
            <span className="spacer" />
            {hints < totalHints && (
              <button type="button" className="btn ghost small" onClick={() => setHints((h) => h + 1)}>
                💡 Tipp {hints + 1}/{totalHints}
              </button>
            )}
            {!showSolution && (
              <button type="button" className="btn ghost small" onClick={reveal}>
                👁 Lösung zeigen
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
