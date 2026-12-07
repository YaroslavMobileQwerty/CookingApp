import { useMutation } from '@tanstack/react-query';

import { parallelizeRecipe } from '~/shared/api/ai';

// E4 «Розкласти паралельно»: the server's planner proposes tracks and dependencies. It needs the
// network; failures come back as `AiError` codes.
export const useParallelizeRecipe = () =>
  useMutation({
    mutationFn: parallelizeRecipe,
    retry: false,
  });
