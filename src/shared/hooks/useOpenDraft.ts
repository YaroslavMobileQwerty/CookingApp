import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { EDITOR_STEPS, type RecipeDraft } from '~/domain/recipe/draft';

const EDITOR_ROUTES = {
  basics: '/editor/[id]/basics',
  ingredients: '/editor/[id]/ingredients',
  steps: '/editor/[id]/steps',
} as const;

// E1 «Продовжити чернетку», H1 «Картка чернетки», D1 «Редагувати»: the editor opens on the step
// where the author stopped, with the earlier steps under it, so «Назад» walks back through them.
export const useOpenDraft = () => {
  const router = useRouter();
  return useCallback(
    (draft: Pick<RecipeDraft, 'id' | 'step'>) => {
      const last = EDITOR_STEPS.indexOf(draft.step);
      EDITOR_STEPS.slice(0, last + 1).forEach(step =>
        router.push({ pathname: EDITOR_ROUTES[step], params: { id: draft.id } }),
      );
    },
    [router],
  );
};
