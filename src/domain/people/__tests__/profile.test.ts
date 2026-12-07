import {
  asRelation,
  BIO_MAX,
  canSaveProfile,
  changedProfileFields,
  cleanProfileText,
  NAME_MAX,
} from '~/domain/people/profile';

describe('people profile', () => {
  it('reads a relation and falls back to none', () => {
    expect(asRelation('friends')).toBe('friends');
    expect(asRelation('blocked')).toBe('none');
    expect(asRelation(null)).toBe('none');
  });

  it('I1 · keeps the name to 40 and the bio to 160', () => {
    const text = cleanProfileText({
      name: `  ${'а'.repeat(NAME_MAX + 5)}  `,
      bio: 'б'.repeat(BIO_MAX + 1),
    });
    expect(text.name).toHaveLength(NAME_MAX);
    expect(text.bio).toHaveLength(BIO_MAX);
    expect(cleanProfileText({ name: ' Оксана   Мельник ', bio: ' ' })).toEqual({
      name: 'Оксана Мельник',
      bio: '',
    });
  });

  it('needs a name to save', () => {
    expect(canSaveProfile({ name: '   ', bio: 'Про себе' })).toBe(false);
    expect(canSaveProfile({ name: 'Оксана', bio: '' })).toBe(true);
  });

  it('lists what changed, ignoring spaces at the ends', () => {
    const before = { name: 'Оксана', bio: '' };
    expect(changedProfileFields(before, { name: 'Оксана ', bio: '' }, false)).toEqual([]);
    expect(changedProfileFields(before, { name: 'Оля', bio: 'Печу' }, true)).toEqual([
      'name',
      'bio',
      'avatar',
    ]);
  });
});
