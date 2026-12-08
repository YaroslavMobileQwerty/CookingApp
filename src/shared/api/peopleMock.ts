import type { NotificationKind } from '~/domain/notifications/feed';
import type { Relation } from '~/domain/people/profile';

import { isDevMember } from './devMember';

// The people of the development build without a project (plan 4.3): a few made-up neighbours, so
// I1–I5 can be tried with no server. Kept in memory: a restart starts over.

export interface MockPerson {
  id: string;
  name: string;
  bio: string;
  avatarPath: string | null;
  recipesCount: number;
}

export interface MockNotification {
  id: string;
  kind: NotificationKind;
  actorId: string | null;
  recipeId: string | null;
  recipeTitle: string | null;
  targetId: string | null;
  createdAt: number;
  readAt: number | null;
}

interface MockWorld {
  me: { name: string; bio: string; avatarPath: string | null };
  people: MockPerson[];
  // From me: `friends`, `sent` or `received`; absent means none.
  relations: Record<string, Exclude<Relation, 'self' | 'none'>>;
  since: Record<string, number>;
  blocked: Record<string, number>;
  notifications: MockNotification[];
  settings: {
    notifyComments: boolean;
    notifyFriends: boolean;
    newRecipeVisibility: 'public' | 'private';
  };
}

const HOUR_MS = 60 * 60 * 1000;

const seed = (): MockWorld => {
  const now = Date.now();
  return {
    // «Мок-профіль» starts with a filled profile; without it the profile is as empty as a new one.
    me: isDevMember()
      ? { name: 'Соломія', bio: 'Готую на двох, люблю супи', avatarPath: null }
      : { name: '', bio: '', avatarPath: null },
    people: [
      {
        id: 'mock-oksana',
        name: 'Оксана',
        bio: 'Печу щонеділі',
        avatarPath: null,
        recipesCount: 3,
      },
      { id: 'mock-taras', name: 'Тарас', bio: '', avatarPath: null, recipesCount: 1 },
      { id: 'mock-maria', name: 'Марія', bio: 'Супи й каші', avatarPath: null, recipesCount: 5 },
      { id: 'mock-andrii', name: 'Андрій', bio: '', avatarPath: null, recipesCount: 0 },
    ],
    relations: { 'mock-oksana': 'friends', 'mock-taras': 'received', 'mock-andrii': 'sent' },
    since: {
      'mock-oksana': now - 72 * HOUR_MS,
      'mock-taras': now - 2 * HOUR_MS,
      'mock-andrii': now - 24 * HOUR_MS,
    },
    blocked: {},
    notifications: [
      {
        id: 'mock-n1',
        kind: 'friend_request',
        actorId: 'mock-taras',
        recipeId: null,
        recipeTitle: null,
        targetId: null,
        createdAt: now - 2 * HOUR_MS,
        readAt: null,
      },
      {
        id: 'mock-n2',
        kind: 'comment',
        actorId: 'mock-oksana',
        recipeId: 'ref-borscht',
        recipeTitle: 'Борщ український',
        targetId: null,
        createdAt: now - 5 * HOUR_MS,
        readAt: null,
      },
      {
        id: 'mock-n3',
        kind: 'friend_cooked',
        actorId: 'mock-oksana',
        recipeId: 'ref-borscht',
        recipeTitle: 'Борщ український',
        targetId: null,
        createdAt: now - 48 * HOUR_MS,
        readAt: now - 47 * HOUR_MS,
      },
    ],
    settings: { notifyComments: true, notifyFriends: true, newRecipeVisibility: 'public' },
  };
};

let world: MockWorld = seed();

export const mockWorld = (): MockWorld => world;

// Tests start every case from the same neighbours.
export const resetPeopleMock = () => {
  world = seed();
};

export const mockPerson = (id: string): MockPerson | undefined =>
  world.blocked[id] === undefined ? world.people.find(person => person.id === id) : undefined;

export const mockRelation = (id: string): Relation => world.relations[id] ?? 'none';

export const mockFriendsCount = (): number =>
  Object.values(world.relations).filter(relation => relation === 'friends').length;
