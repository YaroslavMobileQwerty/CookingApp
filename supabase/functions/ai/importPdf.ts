import {
  numberedLines,
  type PdfRecipe,
  pdfLines,
  pdfSplitAnswerSchema,
  recipesFromSplit,
} from '~/domain/ai/importPdf';
import type { RecipeLocale } from '~/domain/recipe/types';

import { answerSchema } from './answerSchema';
import { InvalidAnswerError } from './parallelize';
import type { ModelProvider, SplitPdfTask } from './provider';

// E1 «З PDF» on the server: the text of the file goes to the model with numbered lines; it answers
// where each recipe starts and ends, and the recipes are cut out of the text here. An answer
// outside the schema is asked again once, then `InvalidAnswerError`.

const ATTEMPTS = 2;

export const SPLIT_PDF_SYSTEM = [
  'You get the text of a PDF file with numbered lines and find the cooking recipes in it.',
  'Answer with JSON that matches the given schema exactly, and nothing else.',
  '- A recipe is a dish with its ingredients and/or its steps. List every recipe, in order.',
  '- For each: its title as written in the file, the line where it starts (its title line) and the line where its last step ends.',
  '- Leave out tables of contents, introductions, adverts and page headers or footers.',
  '- Recipes never overlap. No recipe in the text: answer with an empty list.',
].join('\n');

export const runSplitPdf = async (
  text: string,
  locale: RecipeLocale,
  provider: ModelProvider,
): Promise<PdfRecipe[]> => {
  const lines = pdfLines(text);
  const task: SplitPdfTask = {
    name: 'split_pdf',
    system: SPLIT_PDF_SYSTEM,
    prompt: [`Language of the file (expected): ${locale}`, '', numberedLines(lines)].join('\n'),
    schema: answerSchema(pdfSplitAnswerSchema),
    input: { lines },
  };
  let lastError = 'no answer';
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const parsed = pdfSplitAnswerSchema.safeParse(await provider.generateJson(task));
    if (parsed.success) return recipesFromSplit(lines, parsed.data);
    lastError = parsed.error.message;
  }
  throw new InvalidAnswerError(lastError);
};
