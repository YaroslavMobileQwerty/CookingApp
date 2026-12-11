import { z } from 'zod';

import { MAX_RECIPE_TEXT } from '~/domain/ai/parallelize';
import type { RecipeLocale } from '~/domain/recipe/types';

// E1 «З PDF» (docs/06-interactions/E-create.md; owner decisions 11.12.2026). The app sends the
// file; the server reads its text and finds the recipes in it: a file may hold one or a whole
// cookbook. The app shows what was found; each recipe the person picks (up to five at once) is laid
// out on tracks with the text action `parallelize`, as E4 does with pasted text.

const LOCALES = ['uk', 'en', 'de', 'pt'] as const satisfies readonly RecipeLocale[];

// The largest file the app sends; a bigger one is refused on the device. A cookbook with photos
// is often larger than 5 MB (owner, 11.12.2026). 20 MB is about 27 MB of base64, which the
// function takes (checked 11.12.2026) and holds well within its 256 MB of memory.
export const MAX_PDF_MEGABYTES = 20;
export const MAX_PDF_BYTES = MAX_PDF_MEGABYTES * 1024 * 1024;
// The same limit as base64 text: four characters for every three bytes.
export const MAX_PDF_BASE64 = Math.ceil(MAX_PDF_BYTES / 3) * 4;
// Less text than this is not a recipe: a scan or a picture-only file has none at all.
export const MIN_PDF_TEXT = 40;
// How much of the file the model reads to find recipes; recipes further on are not found.
export const MAX_PDF_SPLIT_TEXT = 60_000;
// The most recipes one file lists.
export const MAX_PDF_RECIPES = 30;
// The most recipes laid out at once: each spends one `create` action.
export const MAX_PDF_PICKS = 5;

export interface ImportPdfRequest {
  locale: RecipeLocale;
  // The file itself, base64.
  pdf: string;
}

export const importPdfRequestSchema = z.object({
  locale: z.enum(LOCALES),
  pdf: z.base64().min(1).max(MAX_PDF_BASE64),
}) satisfies z.ZodType<ImportPdfRequest>;

// One recipe found in the file: its title and its own text, ready for `parallelize`.
export interface PdfRecipe {
  title: string;
  text: string;
}

export const pdfRecipeSchema = z.object({
  title: z.string().trim().min(1).max(200),
  text: z.string().trim().min(1).max(MAX_RECIPE_TEXT),
}) satisfies z.ZodType<PdfRecipe>;

// E1 «Додати K»: the ticked recipes, laid out on the server in one background job.
export interface PdfLayoutRequest {
  locale: RecipeLocale;
  recipes: PdfRecipe[];
}

export const pdfLayoutRequestSchema = z.object({
  locale: z.enum(LOCALES),
  recipes: z.array(pdfRecipeSchema).min(1).max(MAX_PDF_PICKS),
}) satisfies z.ZodType<PdfLayoutRequest>;

export interface ImportPdfResult {
  recipes: PdfRecipe[];
}

export const importPdfResultSchema = z.object({
  recipes: z.array(pdfRecipeSchema).min(1).max(MAX_PDF_RECIPES),
}) satisfies z.ZodType<ImportPdfResult>;

// What the model answers: where each recipe starts and ends, by the line numbers it was shown.
export interface PdfSplitAnswer {
  recipes: { title: string; firstLine: number; lastLine: number }[];
}

export const pdfSplitAnswerSchema = z.object({
  recipes: z.array(
    z.object({
      title: z.string().trim().min(1).max(200),
      firstLine: z.number().int().min(1),
      lastLine: z.number().int().min(1),
    }),
  ),
}) satisfies z.ZodType<PdfSplitAnswer>;

// Text the server took out of the file, or null when it holds too little to be a recipe.
export const usablePdfText = (text: string): string | null => {
  const cleaned = text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned.length >= MIN_PDF_TEXT ? cleaned : null;
};

// The file's text, page after page, until there is as much as the model reads: a long book is
// not read to its end, so its pages cost no time on the server.
export const readPdfPages = async (
  pageCount: number,
  pageText: (pageNumber: number) => Promise<string>,
): Promise<string> => {
  const pages: string[] = [];
  let length = 0;
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    if (length >= MAX_PDF_SPLIT_TEXT) break;
    const text = await pageText(pageNumber);
    pages.push(text);
    length += text.length + 1;
  }
  return pages.join('\n');
};

// The lines the model reads, within `MAX_PDF_SPLIT_TEXT`.
export const pdfLines = (text: string): string[] => {
  const lines: string[] = [];
  let length = 0;
  for (const line of text.slice(0, MAX_PDF_SPLIT_TEXT).split('\n')) {
    lines.push(line);
    length += line.length + 1;
    if (length >= MAX_PDF_SPLIT_TEXT) break;
  }
  return lines;
};

export const numberedLines = (lines: readonly string[]): string =>
  lines.map((line, index) => `${index + 1}| ${line}`).join('\n');

// The recipes the answer points at, cut out of the lines. Ranges outside the text are clamped, an
// empty one is dropped, each text is trimmed to what `parallelize` takes.
export const recipesFromSplit = (lines: readonly string[], answer: PdfSplitAnswer): PdfRecipe[] =>
  answer.recipes
    .flatMap(({ title, firstLine, lastLine }) => {
      const first = Math.max(1, Math.min(firstLine, lines.length));
      const last = Math.max(first, Math.min(lastLine, lines.length));
      const text = lines
        .slice(first - 1, last)
        .join('\n')
        .trim()
        .slice(0, MAX_RECIPE_TEXT)
        .trim();
      return text.length >= MIN_PDF_TEXT ? [{ title: title.trim(), text }] : [];
    })
    .slice(0, MAX_PDF_RECIPES);

// The stand-in: the whole text is one recipe, titled by its first line.
export const mockSplitPdf = (lines: readonly string[]): PdfSplitAnswer => ({
  recipes: [
    {
      title:
        lines
          .find(line => line.trim())
          ?.trim()
          .slice(0, 200) ?? 'PDF',
      firstLine: 1,
      lastLine: Math.max(1, lines.length),
    },
  ],
});
