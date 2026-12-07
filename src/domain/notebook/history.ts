import type { NotebookEdit } from './types';

// E8 «Назад» / «Вперед»: every change of the edit list is one step back.
export interface EditHistory {
  past: NotebookEdit[][];
  present: NotebookEdit[];
  future: NotebookEdit[][];
}

export const startHistory = (present: NotebookEdit[]): EditHistory => ({
  past: [],
  present,
  future: [],
});

export const record = (history: EditHistory, next: NotebookEdit[]): EditHistory => ({
  past: [...history.past, history.present],
  present: next,
  future: [],
});

export const undo = (history: EditHistory): EditHistory => {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
};

export const redo = (history: EditHistory): EditHistory => {
  const [next, ...rest] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future: rest };
};
