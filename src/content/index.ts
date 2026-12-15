import type { Exercise, Unit } from './types';

const modules = import.meta.glob<{ unit: Unit }>('./units/*.ts', { eager: true });

export const units: Unit[] = Object.values(modules)
  .map((m) => m.unit)
  .filter(Boolean)
  .sort((a, b) => a.number - b.number);

export function findUnit(id: string): Unit | undefined {
  return units.find((u) => u.id === id);
}

export function unitExercises(unit: Unit): Exercise[] {
  return unit.lessons.flatMap((l) =>
    l.blocks.flatMap((b) => (b.type === 'exercise' ? [b.exercise] : [])),
  );
}

export function lessonExercises(unit: Unit, lessonIndex: number): Exercise[] {
  return (unit.lessons[lessonIndex]?.blocks ?? []).flatMap((b) =>
    b.type === 'exercise' ? [b.exercise] : [],
  );
}

export const allExercises: Exercise[] = units.flatMap(unitExercises);
