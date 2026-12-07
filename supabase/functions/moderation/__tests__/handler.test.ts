import type { ModelProvider } from '../../ai/model';
import { handleModerationRequest, type ModerationDeps, type StoredRecipe } from '../handler';

const USER = '0b6f2f4e-1c1a-4a8e-9a55-2a1f4d6b7c80';
const OTHER = '9d2a1c3b-4e5f-4a6b-8c7d-1e2f3a4b5c6d';
const RECIPE = '3c1d2e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f';

const stored = (fields: Partial<StoredRecipe> = {}): StoredRecipe => ({
  authorId: USER,
  visibility: 'public',
  moderation: 'pending',
  updatedAt: '2026-12-07T10:00:00Z',
  texts: ['Борщ', '', 'Буряк', 'Борщ'],
  ...fields,
});

const provider = (answer: unknown): ModelProvider => ({
  id: 'test',
  generateJson: jest.fn().mockResolvedValue(answer),
});

const makeDeps = (overrides: Partial<ModerationDeps> = {}): ModerationDeps => ({
  userFromToken: jest.fn().mockResolvedValue(USER),
  loadRecipe: jest.fn().mockResolvedValue(stored()),
  provider: jest.fn().mockResolvedValue(provider({ verdict: 'approve', flags: [] })),
  saveVerdict: jest.fn(async (_id: string, verdict: 'approved' | 'rejected') => verdict),
  logError: jest.fn(),
  ...overrides,
});

const call = (deps: ModerationDeps, body: unknown = { recipeId: RECIPE }) =>
  handleModerationRequest('Bearer token', body, deps);

describe('handleModerationRequest', () => {
  it('needs a session and a recipe id', async () => {
    const deps = makeDeps({ userFromToken: jest.fn().mockResolvedValue(null) });
    expect((await handleModerationRequest(null, { recipeId: RECIPE }, makeDeps())).status).toBe(
      401,
    );
    expect((await call(deps)).status).toBe(401);
    expect((await call(makeDeps(), { recipeId: 'nope' })).status).toBe(400);
  });

  it('answers about someone else’s recipe as a missing one', async () => {
    const deps = makeDeps({ loadRecipe: jest.fn().mockResolvedValue(stored({ authorId: OTHER })) });
    expect(await call(deps)).toEqual({ status: 404, body: { error: 'not_found' } });
    expect(deps.saveVerdict).not.toHaveBeenCalled();
  });

  it('approves a passing recipe for the version it read, each text once', async () => {
    const model = provider({ verdict: 'approve', flags: [] });
    const deps = makeDeps({ provider: jest.fn().mockResolvedValue(model) });

    expect(await call(deps)).toEqual({ status: 200, body: { moderation: 'approved' } });
    expect(deps.saveVerdict).toHaveBeenCalledWith(RECIPE, 'approved', '2026-12-07T10:00:00Z');
    const task = jest.mocked(model.generateJson).mock.calls[0]?.[0];
    expect(task?.input).toEqual({ texts: ['Борщ', 'Буряк'] });
  });

  it('rejects what the model rejects', async () => {
    const deps = makeDeps({
      provider: jest.fn().mockResolvedValue(provider({ verdict: 'reject', flags: ['spam'] })),
    });
    expect(await call(deps)).toEqual({ status: 200, body: { moderation: 'rejected' } });
  });

  it('skips private, hidden and already checked recipes', async () => {
    for (const fields of [
      { visibility: 'private' as const },
      { moderation: 'hidden' as const },
      { moderation: 'approved' as const },
    ]) {
      const deps = makeDeps({ loadRecipe: jest.fn().mockResolvedValue(stored(fields)) });
      expect((await call(deps)).status).toBe(200);
      expect(deps.provider).not.toHaveBeenCalled();
    }
  });

  it('keeps the recipe pending when the model fails or answers out of shape', async () => {
    const broken = makeDeps({ provider: jest.fn().mockResolvedValue(provider({ ok: true })) });
    expect(await call(broken)).toEqual({ status: 502, body: { error: 'invalid_answer' } });
    expect(broken.saveVerdict).not.toHaveBeenCalled();

    const failing: ModelProvider = {
      id: 'test',
      generateJson: jest.fn().mockRejectedValue(new Error('down')),
    };
    const down = makeDeps({ provider: jest.fn().mockResolvedValue(failing) });
    expect(await call(down)).toEqual({ status: 503, body: { error: 'unavailable' } });

    const none = makeDeps({ provider: jest.fn().mockResolvedValue(null) });
    expect((await call(none)).status).toBe(503);
  });

  it('reports the status the recipe has when it changed during the check', async () => {
    const deps = makeDeps({ saveVerdict: jest.fn().mockResolvedValue('pending') });
    expect(await call(deps)).toEqual({ status: 200, body: { moderation: 'pending' } });
  });
});
