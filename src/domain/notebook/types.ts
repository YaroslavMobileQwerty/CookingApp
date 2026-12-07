import type { Unit } from '~/domain/units/types';

// E8 · Зошит (docs/06-interactions/E-create.md, docs/02-architecture.md «Правки»). A rewritten
// recipe is my own copy plus the original's snapshot; what differs between the two is shown as
// handwriting over print. Edits are kept as a list so «Назад» / «Вперед» and «Повернути як було»
// are list operations, and the copy is always rebuilt from the snapshot.

export type RowTarget = { kind: 'ingredient'; id: string } | { kind: 'step'; id: string };
export type NotebookTarget = { kind: 'title' } | RowTarget;

export interface TitleValue {
  kind: 'title';
  title: string;
}

// «для інгредієнта окремо редагуються назва, кількість, одиниця».
export interface IngredientValue {
  kind: 'ingredient';
  name: string;
  amount: number | null;
  unit: Unit;
}

// «для кроку — текст і тривалість».
export interface StepValue {
  kind: 'step';
  text: string;
  durationSec?: number;
}

export type NotebookEdit =
  | { kind: 'replace'; target: NotebookTarget; value: TitleValue | IngredientValue | StepValue }
  | { kind: 'strike'; target: RowTarget }
  | { kind: 'add'; target: RowTarget; value: IngredientValue | StepValue }
  | { kind: 'note'; target: NotebookTarget; text: string };

export type NotebookEditKind = NotebookEdit['kind'];

// «Нотатка»: «до 200 символів».
export const NOTEBOOK_NOTE_MAX_LENGTH = 200;

// A note kept with my copy (docs/02-architecture.md, `Note`); `recipe` is the note on the title.
export interface NotebookNote {
  id: string;
  recipeId: string;
  target: { kind: 'recipe' | 'ingredient' | 'step'; id?: string };
  text: string;
  createdAt: number;
}
