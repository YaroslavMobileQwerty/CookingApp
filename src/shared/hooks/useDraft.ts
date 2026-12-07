import { useCallback } from 'react';

import type { RecipeDraft } from '~/domain/recipe/draft';
import { useDraftsStore } from '~/shared/store/drafts';

// One draft for the editor screens (E2–E4). Every change goes to the drafts store at once, so the
// screens on the stack read the same copy; the store writes it to the device 1 s after the last
// change («Чернетка зберігається на пристрої автоматично»).
export const useDraft = (id: string | undefined) => {
  const draft = useDraftsStore(state => (id ? state.byId[id] : undefined));
  const save = useDraftsStore(state => state.save);

  const update = useCallback(
    (change: (draft: RecipeDraft) => RecipeDraft) => {
      const current = id ? useDraftsStore.getState().byId[id] : undefined;
      if (!current) return;
      save({ ...change(current), updatedAt: Date.now() });
    },
    [id, save],
  );

  return { draft, update };
};
