import { z } from 'zod';

import type { RecipeLocale } from '~/domain/recipe/types';

// C4 · Фото продуктів (docs/06-interactions/C-search.md): a photo of the fridge or the table in,
// the products of our catalogue that are on it out, by id. The model only picks from the
// catalogue the server gives it; an id it makes up is dropped, never added to the catalogue.

const LOCALES = ['uk', 'en', 'de', 'pt'] as const satisfies readonly RecipeLocale[];

// What the providers read inline (Gemini and OpenAI both take these).
export const RECOGNIZE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
] as const;
export type RecognizeMimeType = (typeof RECOGNIZE_MIME_TYPES)[number];

// The photo travels as base64. A camera picture at the app's quality is 1–3 MB; the cap keeps a
// request well under the providers' 20 MB inline limit and the function's memory.
export const MAX_RECOGNIZE_IMAGE_CHARS = 8_000_000;
// The most products one answer keeps; a fuller fridge is trimmed, the rest added by hand.
export const MAX_RECOGNIZED_PRODUCTS = 30;

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

export interface RecognizeImage {
  mimeType: RecognizeMimeType;
  data: string;
}

export interface RecognizeRequest {
  image: RecognizeImage;
  locale: RecipeLocale;
}

export const recognizeRequestSchema = z.object({
  image: z.object({
    mimeType: z.enum(RECOGNIZE_MIME_TYPES),
    data: z.string().min(1).max(MAX_RECOGNIZE_IMAGE_CHARS).regex(BASE64),
  }),
  locale: z.enum(LOCALES),
}) satisfies z.ZodType<RecognizeRequest>;

export interface RecognizeResult {
  // Catalogue ids, in the order the model saw them, without repeats.
  productIds: string[];
}

export const recognizeResultSchema = z.object({
  productIds: z.array(z.string().min(1).max(80)).max(200),
}) satisfies z.ZodType<RecognizeResult>;

// A product the model may name: its id and the name it reads best.
export interface RecognizeCandidate {
  id: string;
  name: string;
}

export type ParseRecognizeResult =
  { ok: true; result: RecognizeResult } | { ok: false; error: string };

// Shape first; then only ids of the catalogue survive, each once, at most MAX_RECOGNIZED_PRODUCTS.
export const parseRecognizeResult = (
  input: unknown,
  catalogue: ReadonlySet<string>,
): ParseRecognizeResult => {
  const parsed = recognizeResultSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  const productIds = [...new Set(parsed.data.productIds)]
    .filter(id => catalogue.has(id))
    .slice(0, MAX_RECOGNIZED_PRODUCTS);
  return { ok: true, result: { productIds } };
};

// Products a photo of a fridge usually shows, for the stand-in that cannot see the picture.
const MOCK_PRODUCTS = ['egg', 'milk', 'tomato', 'onion', 'cheese', 'potato'];
const MOCK_COUNT = 3;

// The stand-in (tests, builds without a key): the first few usual products the catalogue has, or
// its first products when it has none of them.
export const mockRecognize = (catalogue: readonly string[]): RecognizeResult => {
  const known = MOCK_PRODUCTS.filter(id => catalogue.includes(id));
  return { productIds: (known.length > 0 ? known : catalogue).slice(0, MOCK_COUNT) };
};
