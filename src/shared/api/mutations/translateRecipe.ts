import { useMutation } from '@tanstack/react-query';

import type { TranslateRequest } from '~/domain/ai/translate';
import { translateRecipe } from '~/shared/api/ai';

// D1 «Перекласти»: the words of a user's recipe in the app's language. It needs the network;
// failures come back as `AiError` codes.
export const useTranslateRecipe = () =>
  useMutation({
    mutationFn: (input: TranslateRequest) => translateRecipe(input),
    retry: false,
  });
