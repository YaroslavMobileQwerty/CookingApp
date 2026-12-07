// I1–I3 · people (plan 4.3): the limits of a profile and how two people stand to each other.

// I1 «Редагувати»: ім'я до 40, про себе до 160.
export const NAME_MAX = 40;
export const BIO_MAX = 160;

// I3 «Поле пошуку людей»: не менше двох символів.
export const PEOPLE_QUERY_MIN = 2;

// From me to the other person, as `friend_relation` answers on the server.
export const RELATIONS = ['self', 'friends', 'sent', 'received', 'none'] as const;
export type Relation = (typeof RELATIONS)[number];

export const asRelation = (value: string | null | undefined): Relation =>
  (RELATIONS as readonly string[]).includes(value ?? '') ? (value as Relation) : 'none';

export const PROFILE_FIELDS = ['name', 'bio', 'avatar'] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];

export interface ProfileText {
  name: string;
  bio: string;
}

// The saved form of the words: no spaces at the ends, a name without doubled spaces.
export const cleanProfileText = ({ name, bio }: ProfileText): ProfileText => ({
  name: name.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX),
  bio: bio.trim().slice(0, BIO_MAX),
});

// «Зберегти» needs a name: without one nobody can find the person (assumption).
export const canSaveProfile = (text: ProfileText): boolean =>
  cleanProfileText(text).name.length > 0;

// `profile_updated.changed_fields`, in a fixed order.
export const changedProfileFields = (
  before: ProfileText,
  after: ProfileText,
  isAvatarChanged: boolean,
): ProfileField[] => {
  const was = cleanProfileText(before);
  const now = cleanProfileText(after);
  return PROFILE_FIELDS.filter(field =>
    field === 'avatar' ? isAvatarChanged : was[field] !== now[field],
  );
};
