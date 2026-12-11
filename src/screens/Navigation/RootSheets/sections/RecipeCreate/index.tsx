import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { DraftMethod } from '~/domain/recipe/draft';
import type { RecipeLocale } from '~/domain/recipe/types';
import { useOpenDraft } from '~/shared/hooks/useOpenDraft';
import { track } from '~/shared/services/analytics';
import { startDraft } from '~/shared/services/book';
import { useNewRecipeVisibility } from '~/shared/hooks/useNewRecipeVisibility';
import { useDraftsStore } from '~/shared/store/drafts';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';
import { RecipeCreateSheet } from '~/widgets/RecipeCreateSheet';

import { usePdfImport } from './hooks/usePdfImport';

// The one E1 sheet of the app, opened from Home and the book (`useRecipeCreateStore`).
export const RecipeCreate = () => {
  const newRecipeVisibility = useNewRecipeVisibility();
  const router = useRouter();
  const openEditor = useOpenDraft();
  const { i18n } = useTranslation();
  const source = useRecipeCreateStore(state => state.source);
  const close = useRecipeCreateStore(state => state.close);
  const byId = useDraftsStore(state => state.byId);
  const pdf = usePdfImport(close);
  const drafts = useMemo(
    () => Object.values(byId).sort((a, b) => b.updatedAt - a.updatedAt),
    [byId],
  );

  useEffect(() => {
    if (source) track('recipe_create_opened', { source });
  }, [source]);

  const handleSelect = (method: DraftMethod) => {
    track('recipe_create_method_selected', { method });
    // The picker opens over the sheet; E1 closes once a file is picked.
    if (method === 'pdf') {
      pdf.start();
      return;
    }
    close();
    if (method === 'link') {
      router.push('/import');
      return;
    }
    if (method === 'ai') {
      router.push('/generate');
      return;
    }
    const draft = startDraft({
      method,
      visibility: newRecipeVisibility,
      locale: i18n.language as RecipeLocale,
      now: Date.now(),
    });
    track('recipe_draft_created', { method });
    openEditor(draft);
  };

  const handleResume = (draftId: string) => {
    const draft = useDraftsStore.getState().byId[draftId];
    track('recipe_draft_resumed', { recipe_id: draftId });
    close();
    if (draft) openEditor(draft);
  };

  return (
    <RecipeCreateSheet
      isOpen={source !== null}
      drafts={drafts.map(({ id, title, step }) => ({ id, title, step }))}
      onSelect={handleSelect}
      onResume={handleResume}
      onDismiss={close}
    />
  );
};
