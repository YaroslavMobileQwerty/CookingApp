import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '~/shared/store/auth';

import { keys } from '~/shared/api/keys';
import {
  avatarUrl,
  countUnreadNotifications,
  getCommunitySettings,
  getProfile,
  listAuthorRecipes,
  listBlocked,
  listFriends,
  listNotifications,
  searchPeople,
} from '~/shared/api/people';
import { FEATURES } from '~/shared/config/features';
import { PEOPLE_QUERY_MIN } from '~/domain/people/profile';

// People (plan 4.3). Everything here belongs to a signed-in person: a guest has no friends,
// notifications or public profile, so the queries wait for an account.
const useMemberId = (): string | undefined =>
  useAuthStore(state => (state.user && !state.user.isAnonymous ? state.user.id : undefined));

// How often the bell and the feed look again while the app is open.
const FEED_REFRESH_MS = 60 * 1000;

// I1 with `me`, I2 with the person's id.
export const useProfile = (userId: string) => {
  const memberId = useMemberId();
  return useQuery({
    queryKey: keys.profile.detail(userId),
    queryFn: () => getProfile(userId),
    enabled: memberId !== undefined || userId !== 'me',
  });
};

export const useAuthorRecipes = (userId: string, enabled = true) =>
  useQuery({
    queryKey: keys.profile.recipes(userId),
    queryFn: () => listAuthorRecipes(userId),
    enabled,
  });

// A signed link to a private avatar; it lives an hour, so it is fetched again before that.
export const useAvatarUrl = (path: string | null | undefined) =>
  useQuery({
    queryKey: keys.profile.avatar(path ?? ''),
    queryFn: () => avatarUrl(path ?? ''),
    enabled: Boolean(path),
    staleTime: 50 * 60 * 1000,
  });

export const usePeopleSearch = (query: string) => {
  const typed = query.trim();
  return useQuery({
    queryKey: keys.people.search(typed),
    queryFn: () => searchPeople(typed),
    enabled: typed.length >= PEOPLE_QUERY_MIN,
  });
};

export const useFriends = () => {
  const memberId = useMemberId();
  return useQuery({
    queryKey: keys.people.friends(memberId ?? ''),
    queryFn: listFriends,
    enabled: memberId !== undefined,
  });
};

export const useBlocked = () => {
  const memberId = useMemberId();
  return useQuery({
    queryKey: keys.people.blocked(memberId ?? ''),
    queryFn: listBlocked,
    // Not behind the community flag: a block from I6 (a recipe report) needs the list too.
    enabled: memberId !== undefined,
  });
};

export const useNotificationsFeed = () => {
  const memberId = useMemberId();
  return useQuery({
    queryKey: keys.notifications.feed(memberId ?? ''),
    queryFn: listNotifications,
    enabled: memberId !== undefined,
    refetchInterval: FEED_REFRESH_MS,
  });
};

// The bell on B1 and I1. Zero for a guest, and while the community is off.
export const useUnreadCount = (): number => {
  const member = useMemberId();
  const memberId = FEATURES.community ? member : undefined;
  const query = useQuery({
    queryKey: keys.notifications.unread(memberId ?? ''),
    queryFn: countUnreadNotifications,
    enabled: memberId !== undefined,
    refetchInterval: FEED_REFRESH_MS,
  });
  return memberId ? (query.data ?? 0) : 0;
};

export const useCommunitySettings = () => {
  const memberId = useMemberId();
  return useQuery({
    queryKey: keys.community.settings(memberId ?? ''),
    queryFn: getCommunitySettings,
    enabled: memberId !== undefined,
  });
};
