import { FunctionsFetchError } from '@supabase/supabase-js';

import { PROCESS_GROUPS, type ProcessGroup } from '~/domain/cooking/process';
import { NOTIFICATION_KINDS, type NotificationKind } from '~/domain/notifications/feed';
import {
  asRelation,
  cleanProfileText,
  PEOPLE_QUERY_MIN,
  type ProfileText,
  type Relation,
} from '~/domain/people/profile';
import { getConfig } from '~/shared/config/environment';

import { getSupabase } from './client';
import { isDevMember } from './devMember';
import {
  mockFriendsCount,
  mockPerson,
  mockRelation,
  mockWorld,
  type MockNotification,
} from './peopleMock';
import { type SearchHit, withCover } from './search';

// People on the server (plan 4.3): profiles, friends, the notifications feed, the community
// settings of I5, push tokens and deleting the account. Without a project (the development build
// with mocks) the same calls work over a few made-up people in memory (`peopleMock.ts`).

export type PeopleFailure = 'offline' | 'failed';

export class PeopleError extends Error {
  readonly code: PeopleFailure;

  constructor(code: PeopleFailure) {
    super(`People request failed: ${code}`);
    this.name = 'PeopleError';
    this.code = code;
  }
}

export interface Person {
  id: string;
  // Empty for someone who has not given a name yet (only ever me).
  name: string;
  avatarPath: string | null;
  relation: Relation;
}

export interface Profile extends Person {
  bio: string;
  friendsCount: number;
  recipesCount: number;
}

// I3: a friend, or a request either way; `since` is when it was asked or accepted.
export interface FriendRow extends Person {
  since: number;
}

export interface FeedActor {
  id: string;
  name: string;
  avatarPath: string | null;
}

export interface FeedItem {
  id: string;
  kind: NotificationKind;
  actor: FeedActor | null;
  recipeId: string | null;
  recipeTitle: string | null;
  targetId: string | null;
  createdAt: number;
  isRead: boolean;
}

export type RecipeVisibilityDefault = 'public' | 'private';

// I5 «Сповіщення» (comments and friends) and «Нові рецепти бачать». Timer notifications are a
// device setting and stay in the preferences store.
export interface CommunitySettings {
  notifyComments: boolean;
  notifyFriends: boolean;
  newRecipeVisibility: RecipeVisibilityDefault;
}

const MOCK_DELAY_MS = 300;
const AVATAR_URL_TTL_SEC = 60 * 60;
const FEED_LIMIT = 100;
const AUTHOR_RECIPES_LIMIT = 60;

// Without a project, or with «мок-профіль» turned on (`devMember.ts`).
const isMock = (): boolean =>
  getConfig().appEnv === 'development' && (!getSupabase() || isDevMember());
const mockDelay = () => new Promise(resolve => setTimeout(resolve, MOCK_DELAY_MS));

const failureFrom = (error: { message?: string } | Error): PeopleError =>
  error instanceof FunctionsFetchError || /fetch|network/i.test(error.message ?? '')
    ? new PeopleError('offline')
    : new PeopleError('failed');

const client = () => {
  const supabase = getSupabase();
  if (!supabase) throw new PeopleError('failed');
  return supabase;
};

const currentUserId = async (): Promise<string> => {
  const { data } = await client().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new PeopleError('failed');
  return id;
};

const time = (value: string | null | undefined): number => (value ? Date.parse(value) : 0);

const isProcess = (value: string | null): value is ProcessGroup =>
  value !== null && (PROCESS_GROUPS as readonly string[]).includes(value);

const isKind = (value: string): value is NotificationKind =>
  (NOTIFICATION_KINDS as readonly string[]).includes(value);

// Profiles -----------------------------------------------------------------------------------------

export const getProfile = async (userId: string): Promise<Profile | null> => {
  if (isMock()) {
    await mockDelay();
    const world = mockWorld();
    if (userId === 'me') {
      return {
        id: 'me',
        ...world.me,
        relation: 'self',
        friendsCount: mockFriendsCount(),
        recipesCount: 0,
      };
    }
    const person = mockPerson(userId);
    if (!person) return null;
    return {
      id: person.id,
      name: person.name,
      avatarPath: person.avatarPath,
      bio: person.bio,
      relation: mockRelation(person.id),
      friendsCount: 2,
      recipesCount: person.recipesCount,
    };
  }
  const target = userId === 'me' ? await currentUserId() : userId;
  const { data, error } = await client().rpc('get_profile', { target });
  if (error) throw failureFrom(error);
  const row = data?.[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.display_name ?? '',
    avatarPath: row.avatar_path ?? null,
    bio: row.bio ?? '',
    relation: asRelation(row.relation),
    friendsCount: row.friends_count ?? 0,
    recipesCount: row.recipes_count ?? 0,
  };
};

// I2 «Рецепти»: the person's public approved recipes, newest first.
export const listAuthorRecipes = async (userId: string): Promise<SearchHit[]> => {
  if (isMock()) {
    await mockDelay();
    return [];
  }
  const { data, error } = await client()
    .from('recipes')
    .select('id, title, total_sec, parallel_timers, main_process, cover_photo')
    .eq('author_id', userId)
    .eq('visibility', 'public')
    .eq('moderation', 'approved')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(AUTHOR_RECIPES_LIMIT);
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    title: row.title,
    totalSec: row.total_sec,
    parallelTimers: row.parallel_timers,
    process: isProcess(row.main_process) ? row.main_process : 'other',
    ...withCover(row.cover_photo),
    authorId: userId,
  }));
};

// I1 «Зберегти». The avatar is already uploaded (`uploadAvatar`) or `null` to remove it.
export const updateProfile = async (
  text: ProfileText,
  avatarPath: string | null,
): Promise<void> => {
  const { name, bio } = cleanProfileText(text);
  if (isMock()) {
    await mockDelay();
    mockWorld().me = { name, bio, avatarPath };
    return;
  }
  const id = await currentUserId();
  const { error } = await client()
    .from('profiles')
    .update({ display_name: name, bio: bio || null, avatar_path: avatarPath })
    .eq('id', id);
  if (error) throw failureFrom(error);
};

// I1 «Аватар»: the picked photo goes to `avatars/<userId>/…`; returns its path.
export const uploadAvatar = async (localUri: string): Promise<string> => {
  if (isMock()) {
    await mockDelay();
    return localUri;
  }
  const id = await currentUserId();
  let body: ArrayBuffer;
  try {
    body = await (await fetch(localUri)).arrayBuffer();
  } catch {
    throw new PeopleError('failed');
  }
  const path = `${id}/avatar-${Date.now()}.jpg`;
  const { error } = await client()
    .storage.from('avatars')
    .upload(path, body, { contentType: 'image/jpeg', upsert: true });
  if (error) throw failureFrom(error);
  return path;
};

// The old avatar file once the profile points at a new one (or at none). A failure only leaves a
// stray file behind.
export const removeAvatarFile = async (path: string): Promise<void> => {
  if (isMock()) return;
  await client().storage.from('avatars').remove([path]);
};

// Avatars live in a private bucket: the app shows them through a signed link.
export const avatarUrl = async (path: string): Promise<string | null> => {
  if (isMock() || path.startsWith('file:')) return path;
  const { data, error } = await client()
    .storage.from('avatars')
    .createSignedUrl(path, AVATAR_URL_TTL_SEC);
  if (error) return null;
  return data.signedUrl;
};

// Friends ------------------------------------------------------------------------------------------

export const searchPeople = async (query: string): Promise<Person[]> => {
  const typed = query.trim();
  if (typed.length < PEOPLE_QUERY_MIN) return [];
  if (isMock()) {
    await mockDelay();
    const needle = typed.toLocaleLowerCase();
    return mockWorld()
      .people.filter(
        person => mockPerson(person.id) && person.name.toLocaleLowerCase().includes(needle),
      )
      .map(person => ({
        id: person.id,
        name: person.name,
        avatarPath: person.avatarPath,
        relation: mockRelation(person.id),
      }));
  }
  const { data, error } = await client().rpc('search_people', { search_query: typed });
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    name: row.display_name ?? '',
    avatarPath: row.avatar_path ?? null,
    relation: asRelation(row.relation),
  }));
};

// I3: friends and requests both ways, newest first.
export const listFriends = async (): Promise<FriendRow[]> => {
  if (isMock()) {
    await mockDelay();
    const world = mockWorld();
    return Object.entries(world.relations)
      .map(([id, relation]) => ({ person: mockPerson(id), relation, since: world.since[id] ?? 0 }))
      .filter(row => row.person !== undefined)
      .map(({ person, relation, since }) => ({
        id: person!.id,
        name: person!.name,
        avatarPath: person!.avatarPath,
        relation,
        since,
      }))
      .sort((a, b) => b.since - a.since);
  }
  const { data, error } = await client().rpc('list_friends');
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    name: row.display_name ?? '',
    avatarPath: row.avatar_path ?? null,
    relation: asRelation(row.relation),
    since: time(row.since),
  }));
};

const setMockRelation = (id: string, relation: Relation) => {
  const world = mockWorld();
  if (relation === 'none' || relation === 'self') delete world.relations[id];
  else world.relations[id] = relation;
  world.since[id] = Date.now();
};

// «Додати в друзі». A request the other person already sent makes us friends at once.
export const sendFriendRequest = async (userId: string): Promise<Relation> => {
  if (isMock()) {
    await mockDelay();
    const next = mockRelation(userId) === 'received' ? 'friends' : 'sent';
    if (mockRelation(userId) !== 'friends') setMockRelation(userId, next);
    return mockRelation(userId);
  }
  const { data, error } = await client().rpc('send_friend_request', { target: userId });
  if (error) throw failureFrom(error);
  return asRelation(data);
};

export const cancelFriendRequest = async (userId: string): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    if (mockRelation(userId) === 'sent') setMockRelation(userId, 'none');
    return;
  }
  const { error } = await client().rpc('cancel_friend_request', { target: userId });
  if (error) throw failureFrom(error);
};

export const answerFriendRequest = async (userId: string, accept: boolean): Promise<Relation> => {
  if (isMock()) {
    await mockDelay();
    if (mockRelation(userId) === 'received') setMockRelation(userId, accept ? 'friends' : 'none');
    const world = mockWorld();
    world.notifications = world.notifications.filter(
      item => !(item.kind === 'friend_request' && item.actorId === userId),
    );
    return mockRelation(userId);
  }
  const { data, error } = await client().rpc('answer_friend_request', {
    requester: userId,
    accept,
  });
  if (error) throw failureFrom(error);
  return asRelation(data);
};

export const removeFriend = async (userId: string): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    setMockRelation(userId, 'none');
    return;
  }
  const { error } = await client().rpc('remove_friend', { other: userId });
  if (error) throw failureFrom(error);
};

// I3 «Запросити посиланням»: my own invite token, the same for every share.
export const createFriendInvite = async (): Promise<string> => {
  if (isMock()) {
    await mockDelay();
    return 'mock-invite';
  }
  const { data, error } = await client().rpc('create_friend_invite');
  if (error) throw failureFrom(error);
  if (!data) throw new PeopleError('failed');
  return data;
};

// J · «Посилання-запрошення в друзі»: opening it puts the inviter's friend request in front of me
// (`received`), or answers mine (`friends`). Returns the inviter, or `null` for an unknown link
// (or one from someone with a block between us). The mock knows only my own link.
export const acceptFriendInvite = async (
  token: string,
): Promise<{ inviterId: string; relation: Relation } | null> => {
  if (isMock()) {
    await mockDelay();
    return token === 'mock-invite' ? { inviterId: 'me', relation: 'self' } : null;
  }
  const { data, error } = await client().rpc('accept_friend_invite', { invite_token: token });
  if (error) {
    if (error.code === 'P0002') return null;
    throw failureFrom(error);
  }
  const row = data?.[0];
  return row ? { inviterId: row.inviter_id, relation: asRelation(row.relation) } : null;
};

// I5 «Заблоковані»: one person on the list.
export interface BlockedPerson extends FeedActor {
  // The recipe whose report the block came from (I6 «Заблокувати автора»); null otherwise.
  reportedRecipeTitle: string | null;
}

export const listBlocked = async (): Promise<BlockedPerson[]> => {
  if (isMock()) {
    await mockDelay();
    const world = mockWorld();
    return world.people
      .filter(person => world.blocked[person.id] !== undefined)
      .map(person => ({
        id: person.id,
        name: person.name,
        avatarPath: person.avatarPath,
        reportedRecipeTitle: null,
      }));
  }
  const { data, error } = await client().rpc('list_blocked');
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    name: row.display_name ?? '',
    avatarPath: row.avatar_path ?? null,
    reportedRecipeTitle: row.reported_recipe_title || null,
  }));
};

// «Розблокувати» lifts the block at once; the friendship a block ended does not come back.
export const unblockUser = async (userId: string): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    delete mockWorld().blocked[userId];
    return;
  }
  const id = await currentUserId();
  const { error } = await client()
    .from('blocks')
    .delete()
    .eq('blocker_id', id)
    .eq('blocked_id', userId);
  if (error) throw failureFrom(error);
};

// The mock has no server to run `blocks_drop_friendship`: blocking from I2 / I6 calls this.
export const mockBlock = (userId: string) => {
  if (!isMock()) return;
  const world = mockWorld();
  world.blocked[userId] = Date.now();
  delete world.relations[userId];
};

// Notifications ------------------------------------------------------------------------------------

const feedFromMock = (item: MockNotification): FeedItem => {
  const actor = item.actorId ? mockPerson(item.actorId) : undefined;
  return {
    id: item.id,
    kind: item.kind,
    actor: actor ? { id: actor.id, name: actor.name, avatarPath: actor.avatarPath } : null,
    recipeId: item.recipeId,
    recipeTitle: item.recipeTitle,
    targetId: item.targetId,
    createdAt: item.createdAt,
    isRead: item.readAt !== null,
  };
};

export const listNotifications = async (): Promise<FeedItem[]> => {
  if (isMock()) {
    await mockDelay();
    const world = mockWorld();
    return world.notifications
      .filter(item => !item.actorId || world.blocked[item.actorId] === undefined)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(feedFromMock);
  }
  const supabase = client();
  const { data, error } = await supabase
    .from('notifications')
    .select('id, kind, actor_id, recipe_id, target_id, created_at, read_at')
    .order('created_at', { ascending: false })
    .limit(FEED_LIMIT);
  if (error) throw failureFrom(error);
  const rows = (data ?? []).filter(row => isKind(row.kind));
  const actorIds = [...new Set(rows.flatMap(row => (row.actor_id ? [row.actor_id] : [])))];
  const recipeIds = [...new Set(rows.flatMap(row => (row.recipe_id ? [row.recipe_id] : [])))];
  const [actors, recipes] = await Promise.all([
    actorIds.length
      ? supabase.from('profiles').select('id, display_name, avatar_path').in('id', actorIds)
      : Promise.resolve({ data: [], error: null }),
    recipeIds.length
      ? supabase.from('recipes').select('id, title').in('id', recipeIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (actors.error) throw failureFrom(actors.error);
  if (recipes.error) throw failureFrom(recipes.error);
  const actorById = new Map((actors.data ?? []).map(row => [row.id, row]));
  const titleById = new Map((recipes.data ?? []).map(row => [row.id, row.title]));
  return rows.map(row => {
    const actor = row.actor_id ? actorById.get(row.actor_id) : undefined;
    return {
      id: row.id,
      kind: row.kind as NotificationKind,
      actor: actor
        ? { id: actor.id, name: actor.display_name ?? '', avatarPath: actor.avatar_path }
        : null,
      recipeId: row.recipe_id,
      recipeTitle: row.recipe_id ? (titleById.get(row.recipe_id) ?? null) : null,
      targetId: row.target_id,
      createdAt: time(row.created_at),
      isRead: row.read_at !== null,
    };
  });
};

export const countUnreadNotifications = async (): Promise<number> => {
  if (isMock()) {
    const world = mockWorld();
    return world.notifications.filter(
      item => item.readAt === null && (!item.actorId || world.blocked[item.actorId] === undefined),
    ).length;
  }
  const { count, error } = await client()
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null);
  if (error) throw failureFrom(error);
  return count ?? 0;
};

// One record when it is opened; every unread one with no ids («Позначити все прочитаним»).
// Returns how many became read.
export const markNotificationsRead = async (ids?: readonly string[]): Promise<number> => {
  if (isMock()) {
    const now = Date.now();
    let marked = 0;
    for (const item of mockWorld().notifications) {
      if (item.readAt === null && (!ids || ids.includes(item.id))) {
        item.readAt = now;
        marked += 1;
      }
    }
    return marked;
  }
  const { data, error } = await client().rpc(
    'mark_notifications_read',
    ids ? { ids: [...ids] } : {},
  );
  if (error) throw failureFrom(error);
  return data ?? 0;
};

// I5 community settings ----------------------------------------------------------------------------

export const DEFAULT_COMMUNITY_SETTINGS: CommunitySettings = {
  notifyComments: true,
  notifyFriends: true,
  newRecipeVisibility: 'public',
};

export const getCommunitySettings = async (): Promise<CommunitySettings> => {
  if (isMock()) return { ...mockWorld().settings };
  const { data, error } = await client()
    .from('user_preferences')
    .select('notify_comments, notify_friends, new_recipe_visibility')
    .maybeSingle();
  if (error) throw failureFrom(error);
  if (!data) return DEFAULT_COMMUNITY_SETTINGS;
  return {
    notifyComments: data.notify_comments,
    notifyFriends: data.notify_friends,
    newRecipeVisibility: data.new_recipe_visibility === 'private' ? 'private' : 'public',
  };
};

export const updateCommunitySettings = async (patch: Partial<CommunitySettings>): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    Object.assign(mockWorld().settings, patch);
    return;
  }
  const id = await currentUserId();
  const { error } = await client()
    .from('user_preferences')
    .update({
      ...(patch.notifyComments !== undefined && { notify_comments: patch.notifyComments }),
      ...(patch.notifyFriends !== undefined && { notify_friends: patch.notifyFriends }),
      ...(patch.newRecipeVisibility !== undefined && {
        new_recipe_visibility: patch.newRecipeVisibility,
      }),
    })
    .eq('user_id', id);
  if (error) throw failureFrom(error);
};

// Push tokens --------------------------------------------------------------------------------------

export const registerPushToken = async (
  token: string,
  platform: 'ios' | 'android',
  locale: string,
): Promise<void> => {
  if (isMock()) return;
  const { error } = await client().rpc('register_push_token', {
    device_token: token,
    device_platform: platform,
    device_locale: locale,
  });
  if (error) throw failureFrom(error);
};

export const forgetPushToken = async (token: string): Promise<void> => {
  if (isMock()) return;
  const { error } = await client().rpc('forget_push_token', { device_token: token });
  if (error) throw failureFrom(error);
};

// Account ------------------------------------------------------------------------------------------

// I5 «Видалити назавжди»: the `account` function removes the files and the account.
export const deleteAccount = async (): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    return;
  }
  const { error } = await client().functions.invoke('account', { method: 'POST' });
  if (error) throw failureFrom(error);
};
