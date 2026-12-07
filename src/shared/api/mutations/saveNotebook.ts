import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { NotebookEdit } from '~/domain/notebook/types';
import { LOCAL_AUTHOR_ID } from '~/shared/api/mutations/publishDraft';
import { type OpenNotebook, saveNotebook } from '~/shared/services/notebook';
import { useAuthStore } from '~/shared/store/auth';

import { keys } from '~/shared/api/keys';

// E8 «Зберегти в мою книгу»: the copy is saved on the device and queued for the server; nothing
// waits for the network.
export const useSaveNotebook = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { notebook: OpenNotebook; edits: readonly NotebookEdit[] }) =>
      saveNotebook({
        ...input,
        authorId: useAuthStore.getState().user?.id ?? LOCAL_AUTHOR_ID,
        now: Date.now(),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.recipe.all }),
    networkMode: 'always',
    retry: false,
  });
};
