import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { RecipeDraft } from '~/domain/recipe/draft';
import { publishDraft } from '~/shared/services/book';
import { useAuthStore } from '~/shared/store/auth';

import { keys } from '~/shared/api/keys';
import { LOCAL_AUTHOR_ID } from '~/shared/api/recipeRows';

export { LOCAL_AUTHOR_ID } from '~/shared/api/recipeRows';

// E4 «Опублікувати» / «Зберегти», E7 «Виглядає добре — зберегти»: the recipe is saved on the device
// and queued for the server; nothing waits for the network.
export const usePublishDraft = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (draft: RecipeDraft) =>
      publishDraft(draft, useAuthStore.getState().user?.id ?? LOCAL_AUTHOR_ID, Date.now()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.recipe.all }),
    networkMode: 'always',
    retry: false,
  });
};
