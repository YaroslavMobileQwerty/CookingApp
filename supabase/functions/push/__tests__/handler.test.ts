import { handlePushRequest, type PushDeps } from '../handler';

const RECIPIENT = '0b6f2f4e-1c1a-4a8e-9a55-2a1f4d6b7c80';
const ACTOR = '9d2a1c3b-4e5f-4a6b-8c7d-1e2f3a4b5c6d';
const ID = '3c1d2e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f';

const webhook = (kind = 'friend_request') => ({
  type: 'INSERT',
  table: 'notifications',
  record: {
    id: ID,
    recipient_id: RECIPIENT,
    kind,
    actor_id: ACTOR,
    recipe_id: null,
    target_id: null,
  },
});

const makeDeps = (overrides: Partial<PushDeps> = {}): PushDeps => ({
  secret: 'secret',
  preferences: jest.fn().mockResolvedValue({ comments: true, friends: true }),
  devices: jest.fn().mockResolvedValue([
    { token: 'ExponentPushToken[a]', locale: 'uk' },
    { token: 'ExponentPushToken[b]', locale: 'de' },
  ]),
  actorName: jest.fn().mockResolvedValue('Анна'),
  send: jest.fn().mockResolvedValue(undefined),
  logError: jest.fn(),
  ...overrides,
});

describe('handlePushRequest', () => {
  it('answers only the webhook with the secret', async () => {
    expect(
      (await handlePushRequest('secret', webhook(), makeDeps({ secret: undefined }))).status,
    ).toBe(503);
    expect((await handlePushRequest('wrong', webhook(), makeDeps())).status).toBe(401);
    expect((await handlePushRequest('secret', { type: 'UPDATE' }, makeDeps())).status).toBe(400);
  });

  it('I4 · sends one push per device, in its language, with where to open', async () => {
    const deps = makeDeps();
    const reply = await handlePushRequest('secret', webhook(), deps);
    expect(reply).toEqual({ status: 200, body: { sent: 2 } });
    expect(deps.send).toHaveBeenCalledWith([
      {
        to: 'ExponentPushToken[a]',
        body: 'Запит у друзі від Анна',
        data: {
          notificationId: ID,
          kind: 'friend_request',
          actorId: ACTOR,
          recipeId: null,
          targetId: null,
        },
        sound: 'default',
      },
      expect.objectContaining({
        to: 'ExponentPushToken[b]',
        body: 'Анна möchte mit dir befreundet sein',
      }),
    ]);
  });

  it('I5 · a kind turned off sends nothing', async () => {
    const deps = makeDeps({
      preferences: jest.fn().mockResolvedValue({ comments: true, friends: false }),
    });
    expect((await handlePushRequest('secret', webhook(), deps)).body).toEqual({ sent: 0 });
    expect(deps.send).not.toHaveBeenCalled();
    expect((await handlePushRequest('secret', webhook('comment'), deps)).body).toEqual({ sent: 2 });
  });

  it('reports a failed send', async () => {
    const deps = makeDeps({ send: jest.fn().mockRejectedValue(new Error('expo')) });
    expect((await handlePushRequest('secret', webhook(), deps)).status).toBe(503);
    expect(deps.logError).toHaveBeenCalled();
  });
});
