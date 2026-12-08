import { getConfig } from '~/shared/config/environment';
import { storage } from '~/shared/services/storage';

// Development only: «Увімкнути мок-профіль» on B1. The app then treats this device's anonymous
// account as a signed-in person, and people, friends, notifications and comments come from the
// made-up neighbours of `peopleMock.ts`, so I1–I5 can be tried without a real sign-in. Recipes,
// search and sync keep talking to the project as the anonymous account. Kept across restarts.
const DEV_MEMBER_KEY = 'dev.mockMember';

export const isDevMember = (): boolean =>
  getConfig().appEnv === 'development' && storage.getBoolean(DEV_MEMBER_KEY) === true;

export const setDevMember = (next: boolean) => {
  if (next) storage.set(DEV_MEMBER_KEY, true);
  else storage.remove(DEV_MEMBER_KEY);
};
