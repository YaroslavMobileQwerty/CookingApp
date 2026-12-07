import { deepLinkKind, deepLinkKindOfUrl } from '~/domain/links/deepLink';

describe('deepLinkKind', () => {
  it('J2 · names the kind of every link the app shares', () => {
    expect(deepLinkKind('recipe/r1', {})).toBe('recipe');
    expect(deepLinkKind('recipe/r1/comments', { commentId: 'c1' })).toBe('comments');
    expect(deepLinkKind('recipe/r1/photos', {})).toBe('photos');
    expect(deepLinkKind('user/u1', {})).toBe('profile');
    expect(deepLinkKind('user/u1', { invite: 'tok' })).toBe('invite');
    expect(deepLinkKind('book/collection/c1', null)).toBe('collection');
  });

  it('ignores the dev client and paths the app does not share', () => {
    expect(deepLinkKind('expo-development-client/', { url: 'http://x' })).toBeNull();
    expect(deepLinkKind('recipe/r1/notebook', {})).toBeNull();
    expect(deepLinkKind('recipe', {})).toBeNull();
    expect(deepLinkKind(null, {})).toBeNull();
    expect(deepLinkKind('book/history', {})).toBeNull();
  });

  it('reads a whole app link', () => {
    expect(deepLinkKindOfUrl('cookingapp://recipe/r1/comments?commentId=c1')).toBe('comments');
    expect(deepLinkKindOfUrl('cookingapp://user/u1?invite=tok')).toBe('invite');
    expect(deepLinkKindOfUrl('cookingapp://user/u1')).toBe('profile');
    expect(deepLinkKindOfUrl('not a link')).toBeNull();
  });
});
