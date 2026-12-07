import { type AccountDeps, handleAccountDeletion } from '../handler';

const USER = '0b6f2f4e-1c1a-4a8e-9a55-2a1f4d6b7c80';

const makeDeps = (overrides: Partial<AccountDeps> = {}): AccountDeps => ({
  userFromToken: jest.fn().mockResolvedValue(USER),
  removeFiles: jest.fn().mockResolvedValue(undefined),
  deleteUser: jest.fn().mockResolvedValue(undefined),
  logError: jest.fn(),
  ...overrides,
});

describe('handleAccountDeletion', () => {
  it('needs a session', async () => {
    const deps = makeDeps({ userFromToken: jest.fn().mockResolvedValue(null) });
    expect((await handleAccountDeletion(null, makeDeps())).status).toBe(401);
    expect((await handleAccountDeletion('Bearer stale', deps)).status).toBe(401);
    expect(deps.deleteUser).not.toHaveBeenCalled();
  });

  it('I5 · removes the files, then the account', async () => {
    const order: string[] = [];
    const deps = makeDeps({
      removeFiles: jest.fn(async () => {
        order.push('files');
      }),
      deleteUser: jest.fn(async () => {
        order.push('user');
      }),
    });
    const reply = await handleAccountDeletion('Bearer token', deps);
    expect(reply).toEqual({ status: 200, body: { deleted: true } });
    expect(deps.removeFiles).toHaveBeenCalledWith(USER);
    expect(order).toEqual(['files', 'user']);
  });

  it('keeps the account when the files could not be removed', async () => {
    const deps = makeDeps({ removeFiles: jest.fn().mockRejectedValue(new Error('storage')) });
    expect((await handleAccountDeletion('Bearer token', deps)).status).toBe(503);
    expect(deps.deleteUser).not.toHaveBeenCalled();
    expect(deps.logError).toHaveBeenCalled();
  });
});
