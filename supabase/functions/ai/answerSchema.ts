import { z } from 'zod';

// The longest list of plain strings (ids, tags) an answer may hold: no step of a recipe within
// `MAX_RECIPE_TEXT` uses or waits for that many. Models sometimes get stuck repeating such a list
// (the quality run of 07.12.2026 caught Gemini writing one step's ingredient ids until the length
// limit); with a cap in the schema the provider stops the list there, and the answer is checked
// as usual. Only string lists are capped: Gemini refuses a schema whose nested object lists carry
// caps too («too many states for serving»).
export const ANSWER_LIST_CAP = 40;

const capLists = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(capLists);
  if (!node || typeof node !== 'object') return node;
  const entries = Object.entries(node as Record<string, unknown>).map(
    ([key, value]) => [key, capLists(value)] as const,
  );
  const capped = Object.fromEntries(entries) as Record<string, unknown>;
  const items = capped.items as { type?: unknown } | undefined;
  return capped.type === 'array' && items?.type === 'string' && capped.maxItems === undefined
    ? { ...capped, maxItems: ANSWER_LIST_CAP }
    : capped;
};

// The JSON schema a provider is held to, built from the zod schema the answer is parsed with.
export const answerSchema = (schema: z.ZodType): Record<string, unknown> =>
  capLists(z.toJSONSchema(schema)) as Record<string, unknown>;
