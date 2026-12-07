import {
  asPushLocale,
  eventTypeOf,
  preferenceOf,
  pushBody,
  targetOf,
} from '~/domain/notifications/feed';

const RECIPE = '3c1d2e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f';
const ACTOR = '9d2a1c3b-4e5f-4a6b-8c7d-1e2f3a4b5c6d';

describe('notifications feed', () => {
  it('I5 · a friend request follows «друзі», the rest «коментарі й питання»', () => {
    expect(preferenceOf('friend_request')).toBe('friends');
    expect(preferenceOf('comment')).toBe('comments');
    expect(preferenceOf('friend_cooked')).toBe('comments');
  });

  it('writes the push in the device language, with a fallback for a nameless actor', () => {
    expect(pushBody('comment', 'Оксана', 'uk')).toBe('Новий коментар від Оксана');
    expect(pushBody('friend_request', null, 'en')).toBe('Someone wants to be friends');
    expect(asPushLocale('fr')).toBe('en');
  });

  it('names an answer `reply` for analytics', () => {
    expect(eventTypeOf('answer')).toBe('reply');
    expect(eventTypeOf('question')).toBe('question');
  });

  it('I4 · opens D3, I2, D4 or D1', () => {
    const base = { actorId: ACTOR, recipeId: RECIPE, targetId: null };
    expect(targetOf({ ...base, kind: 'comment' })).toEqual({
      screen: 'comments',
      recipeId: RECIPE,
      commentId: null,
    });
    expect(targetOf({ ...base, kind: 'friend_request' })).toEqual({
      screen: 'user',
      userId: ACTOR,
    });
    expect(targetOf({ ...base, kind: 'friend_cooked', targetId: 'p1' })).toEqual({
      screen: 'photos',
      recipeId: RECIPE,
      photoId: 'p1',
    });
    expect(targetOf({ ...base, kind: 'friend_cooked' })).toEqual({
      screen: 'recipe',
      recipeId: RECIPE,
    });
    expect(targetOf({ ...base, kind: 'answer', recipeId: null })).toBeNull();
  });
});
