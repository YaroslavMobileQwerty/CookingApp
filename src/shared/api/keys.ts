// Every query key, so no call site writes one by hand. Each entity starts with its own name;
// invalidating `keys.profile.all` refreshes everything about profiles.
export const keys = {
  account: {
    all: ['account'] as const,
    detail: (userId: string) => ['account', userId] as const,
  },
  profile: {
    all: ['profile'] as const,
    // `me` for my own profile.
    detail: (userId: string) => ['profile', userId] as const,
    recipes: (userId: string) => ['profile', userId, 'recipes'] as const,
    avatar: (path: string) => ['profile', 'avatar', path] as const,
  },
  people: {
    all: ['people'] as const,
    search: (query: string) => ['people', 'search', query] as const,
    friends: (userId: string) => ['people', 'friends', userId] as const,
    blocked: (userId: string) => ['people', 'blocked', userId] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    feed: (userId: string) => ['notifications', 'feed', userId] as const,
    unread: (userId: string) => ['notifications', 'unread', userId] as const,
  },
  community: {
    all: ['community'] as const,
    settings: (userId: string) => ['community', userId] as const,
  },
  comments: {
    all: ['comments'] as const,
    list: (recipeId: string, kind: string) => ['comments', recipeId, 'list', kind] as const,
    replies: (threadId: string) => ['comments', 'replies', threadId] as const,
    counts: (recipeId: string) => ['comments', recipeId, 'counts'] as const,
  },
  cookedPhotos: {
    all: ['cookedPhotos'] as const,
    recipe: (recipeId: string) => ['cookedPhotos', 'recipe', recipeId] as const,
    author: (authorId: string) => ['cookedPhotos', 'author', authorId] as const,
    media: (path: string) => ['cookedPhotos', 'media', path] as const,
  },
  recipe: {
    all: ['recipe'] as const,
    // A recipe of the base is shown in the reader's language, so the language is part of the key.
    detail: (id: string, locale: string) => ['recipe', id, locale] as const,
    starters: (locale: string) => ['recipe', 'starters', locale] as const,
    device: (locale: string) => ['recipe', 'device', locale] as const,
  },
  search: {
    all: ['search'] as const,
    // Filters are part of the key, so a change of filters is a new search.
    results: (scope: string, query: string, locale: string, filters: unknown) =>
      ['search', 'results', scope, query, locale, filters] as const,
    count: (scope: string, query: string, locale: string, filters: unknown) =>
      ['search', 'count', scope, query, locale, filters] as const,
    suggestions: (typed: string, locale: string) =>
      ['search', 'suggestions', typed, locale] as const,
    // B1 «Що приготувати сьогодні»: the pool depends on the A3 restrictions.
    today: (locale: string, without: unknown) => ['search', 'today', locale, without] as const,
    // C5 · the base recipes a discover query may match.
    discover: (locale: string, query: unknown) => ['search', 'discover', locale, query] as const,
  },
  preferences: {
    all: ['preferences'] as const,
    detail: (userId: string) => ['preferences', userId] as const,
  },
  planOffers: {
    all: ['planOffers'] as const,
  },
  planLimits: {
    all: ['planLimits'] as const,
    detail: (userId: string) => ['planLimits', userId] as const,
  },
} as const;
