import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// Notes written while cooking (F2 «Дописати нотатку», F7), kept on the device per recipe until
// the notebook (plan 2.5) takes them over. Up to 200 characters each.
export const NOTE_MAX_LENGTH = 200;

// Where the note was written: F2 «Дописати нотатку», F7, or D1 «Мої нотатки» · «Дописати».
// Older notes have none.
export type NoteSource = 'cooking' | 'finish' | 'recipe';

export interface CookingNote {
  text: string;
  at: number;
  source?: NoteSource;
}

interface PersistedNotes {
  byRecipe: Record<string, CookingNote[]>;
}

interface NotesState extends PersistedNotes {
  addNote: (recipeId: string, text: string, now: number, source?: NoteSource) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedNotes =>
  fromVersion === VERSION && persisted && typeof persisted === 'object'
    ? { byRecipe: {}, ...(persisted as Partial<PersistedNotes>) }
    : { byRecipe: {} };

export const useNotesStore = create<NotesState>()(
  persist(
    set => ({
      byRecipe: {},
      addNote: (recipeId, text, now, source) =>
        set(state => ({
          byRecipe: {
            ...state.byRecipe,
            [recipeId]: [
              ...(state.byRecipe[recipeId] ?? []),
              { text: text.slice(0, NOTE_MAX_LENGTH), at: now, ...(source ? { source } : {}) },
            ],
          },
        })),
    }),
    persistOptions<NotesState, PersistedNotes>({
      name: 'notes',
      version: VERSION,
      migrate,
      partialize: ({ byRecipe }) => ({ byRecipe }),
    }),
  ),
);
