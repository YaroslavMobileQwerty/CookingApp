// J2 · «Посилання на …»: which kind of app link was opened, for `deep_link_opened` (decided
// 06.12.2026, Т70: one kind per link, to see which links people use). Paths as the app shares them
// (`shared/services/share`): `recipe/<id>`, `recipe/<id>/comments`, `recipe/<id>/photos`,
// `user/<id>` (with `?invite=` for a friend invite), `book/collection/<id>`.

export const DEEP_LINK_KINDS = [
  'recipe',
  'comments',
  'photos',
  'profile',
  'invite',
  'collection',
] as const;
export type DeepLinkKind = (typeof DEEP_LINK_KINDS)[number];

type QueryParams = Record<string, string | string[] | undefined> | null | undefined;

// `null` for anything else: the dev client's own address, a path the app does not share.
export const deepLinkKind = (path: string | null, query: QueryParams): DeepLinkKind | null => {
  const parts = (path ?? '').split('/').filter(part => part.length > 0);
  const [root, id, tail] = parts;
  if (!id) return null;
  if (root === 'recipe') {
    if (parts.length === 2) return 'recipe';
    if (parts.length === 3 && tail === 'comments') return 'comments';
    if (parts.length === 3 && tail === 'photos') return 'photos';
    return null;
  }
  if (root === 'user' && parts.length === 2) return query?.invite ? 'invite' : 'profile';
  if (root === 'book' && id === 'collection' && parts.length === 3) return 'collection';
  return null;
};

// `cookingapp://recipe/r1/comments?commentId=c1` → its kind. The scheme and the host-less path are
// all the app's own links have.
export const deepLinkKindOfUrl = (url: string): DeepLinkKind | null => {
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^?#]*)(?:\?([^#]*))?/i.exec(url);
  if (!match) return null;
  const query: Record<string, string> = {};
  for (const pair of (match[2] ?? '').split('&')) {
    const [key, value = ''] = pair.split('=');
    if (key) query[key] = value;
  }
  return deepLinkKind(match[1] ?? '', query);
};
