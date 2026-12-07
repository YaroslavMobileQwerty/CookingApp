import { z } from 'zod';

// I4 · the notifications feed (plan 4.3). The server writes a record; a push goes out for it when
// the person keeps that kind on in I5 «Сповіщення».

export const NOTIFICATION_KINDS = [
  'comment',
  'question',
  'answer',
  'friend_request',
  'friend_cooked',
] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

// I5 «Сповіщення»: «коментарі й питання» and «друзі». «Друг приготував твій рецепт» is about my
// recipe, so it follows «коментарі й питання» (assumption).
export type PushPreference = 'comments' | 'friends';

export const preferenceOf = (kind: NotificationKind): PushPreference =>
  kind === 'friend_request' ? 'friends' : 'comments';

export const PUSH_LOCALES = ['uk', 'en', 'de', 'pt'] as const;
export type PushLocale = (typeof PUSH_LOCALES)[number];

// The push words, written on the server where the app's i18n does not reach. `{name}` is the
// person who acted. Kept in step with `notifications.kinds.*` in the app's locales.
const TEXTS: Record<PushLocale, Record<NotificationKind, string>> = {
  uk: {
    comment: 'Новий коментар від {name}',
    question: 'Нове питання від {name}',
    answer: 'Відповідь від {name}',
    friend_request: 'Запит у друзі від {name}',
    friend_cooked: '{name} — готували за твоїм рецептом',
  },
  en: {
    comment: '{name} commented on your recipe',
    question: '{name} asked about your recipe',
    answer: '{name} answered your question',
    friend_request: '{name} wants to be friends',
    friend_cooked: '{name} cooked your recipe',
  },
  de: {
    comment: '{name} hat dein Rezept kommentiert',
    question: '{name} hat eine Frage zu deinem Rezept',
    answer: '{name} hat deine Frage beantwortet',
    friend_request: '{name} möchte mit dir befreundet sein',
    friend_cooked: '{name} hat dein Rezept gekocht',
  },
  pt: {
    comment: '{name} comentou sua receita',
    question: '{name} perguntou sobre sua receita',
    answer: '{name} respondeu sua pergunta',
    friend_request: '{name} quer ser seu amigo',
    friend_cooked: '{name} preparou sua receita',
  },
};

// Someone without a name yet.
const SOMEONE: Record<PushLocale, string> = {
  uk: 'Хтось',
  en: 'Someone',
  de: 'Jemand',
  pt: 'Alguém',
};

export const pushBody = (
  kind: NotificationKind,
  actorName: string | null,
  locale: PushLocale,
): string => TEXTS[locale][kind].replace('{name}', actorName?.trim() || SOMEONE[locale]);

export const asPushLocale = (value: string | null | undefined): PushLocale =>
  (PUSH_LOCALES as readonly string[]).includes(value ?? '') ? (value as PushLocale) : 'en';

// What a push carries, so a tap opens the right place (I4 rows).
export const pushDataSchema = z.object({
  notificationId: z.uuid(),
  kind: z.enum(NOTIFICATION_KINDS),
  actorId: z.uuid().nullable(),
  recipeId: z.uuid().nullable(),
  targetId: z.uuid().nullable(),
});
export type PushData = z.infer<typeof pushDataSchema>;

// The database webhook body for a new record.
export const notificationRecordSchema = z.object({
  id: z.uuid(),
  recipient_id: z.uuid(),
  kind: z.enum(NOTIFICATION_KINDS),
  actor_id: z.uuid().nullable(),
  recipe_id: z.uuid().nullable(),
  target_id: z.uuid().nullable(),
});

// `notification_item_tapped.type`: the catalogue calls an answer `reply`.
export type NotificationEventType =
  'comment' | 'question' | 'reply' | 'friend_request' | 'friend_cooked';

export const eventTypeOf = (kind: NotificationKind): NotificationEventType =>
  kind === 'answer' ? 'reply' : kind;

// Where a record opens (I4): D3 on the comment, I2 for a request, D4 on the photo or D1.
export type NotificationTarget =
  | { screen: 'comments'; recipeId: string; commentId: string | null }
  | { screen: 'user'; userId: string }
  | { screen: 'photos'; recipeId: string; photoId: string }
  | { screen: 'recipe'; recipeId: string };

export const targetOf = (record: {
  kind: NotificationKind;
  actorId: string | null;
  recipeId: string | null;
  targetId: string | null;
}): NotificationTarget | null => {
  switch (record.kind) {
    case 'comment':
    case 'question':
    case 'answer':
      return record.recipeId
        ? { screen: 'comments', recipeId: record.recipeId, commentId: record.targetId }
        : null;
    case 'friend_request':
      return record.actorId ? { screen: 'user', userId: record.actorId } : null;
    case 'friend_cooked':
      if (!record.recipeId) return null;
      return record.targetId
        ? { screen: 'photos', recipeId: record.recipeId, photoId: record.targetId }
        : { screen: 'recipe', recipeId: record.recipeId };
  }
};
