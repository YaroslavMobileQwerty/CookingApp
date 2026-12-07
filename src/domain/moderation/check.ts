import { z } from 'zod';

// The AI check before a recipe becomes public (plan 4.1; docs/05-open-questions.md, question 18).
// The `moderation` edge function reads the recipe's words on the server, asks the model, and
// writes `approved` or `rejected` on the recipe. A person decides on reports afterwards.

export type RecipeModeration = 'pending' | 'approved' | 'rejected' | 'hidden';

export const moderationRequestSchema = z.object({ recipeId: z.uuid() });
export type ModerationRequest = z.infer<typeof moderationRequestSchema>;

// What the model judges: every piece of text a reader would see, in order.
export interface ModerationInput {
  texts: string[];
}

export const MODERATION_FLAGS = [
  'spam',
  'offensive',
  'sexual',
  'dangerous',
  'personal_data',
  'not_a_recipe',
] as const;
export type ModerationFlag = (typeof MODERATION_FLAGS)[number];

export const moderationAnswerSchema = z.object({
  verdict: z.enum(['approve', 'reject']),
  flags: z.array(z.enum(MODERATION_FLAGS)),
});
export type ModerationAnswer = z.infer<typeof moderationAnswerSchema>;

// The status a verdict writes.
export const verdictStatus = (answer: ModerationAnswer): 'approved' | 'rejected' =>
  answer.verdict === 'approve' ? 'approved' : 'rejected';

// Texts without empties and repeats, each cut to a length the model reads in full.
const TEXT_MAX = 2000;
export const moderationTexts = (texts: readonly (string | null | undefined)[]): string[] => {
  const seen = new Set<string>();
  return texts.flatMap(text => {
    const value = text?.trim().slice(0, TEXT_MAX) ?? '';
    if (!value || seen.has(value)) return [];
    seen.add(value);
    return [value];
  });
};

// Until a model is chosen (docs/owner-questions.md, ПЛ5) the check passes everything, so a recipe
// becomes public once it reaches the server.
export const mockModerate = (_input: ModerationInput): ModerationAnswer => ({
  verdict: 'approve',
  flags: [],
});
