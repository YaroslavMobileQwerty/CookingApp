// The `account` edge function without Deno (plan 4.3): I5 «Видалити назавжди». It removes the
// person's files (covers, step photos, avatar, comment and cooked-dish photos) and then the account
// itself; every table row goes with it through `on delete cascade`. `index.ts` wires the real
// dependencies.

export interface AccountDeps {
  userFromToken: (token: string) => Promise<string | null>;
  removeFiles: (userId: string) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  logError: (message: string, error?: unknown) => void;
}

export type AccountErrorCode = 'unauthorized' | 'unavailable';

export interface AccountReply {
  status: number;
  body: { deleted: true } | { error: AccountErrorCode };
}

const bearer = (authorization: string | null): string | null =>
  authorization?.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;

export const handleAccountDeletion = async (
  authorization: string | null,
  deps: AccountDeps,
): Promise<AccountReply> => {
  const token = bearer(authorization);
  const userId = token ? await deps.userFromToken(token) : null;
  if (!userId) return { status: 401, body: { error: 'unauthorized' } };
  try {
    // Files first: once the account is gone nothing points at them any more.
    await deps.removeFiles(userId);
    await deps.deleteUser(userId);
    return { status: 200, body: { deleted: true } };
  } catch (error) {
    deps.logError('account deletion failed', error);
    return { status: 503, body: { error: 'unavailable' } };
  }
};
