import { handleRevenueCatEvent, type RevenueCatDeps } from '../handler';

const USER = '0b6f2f4e-1c1a-4a8e-9a55-2a1f4d6b7c80';
const OTHER = '9d2a1c3b-4e5f-4a6b-8c7d-1e2f3a4b5c6d';
const SECRET = 'Bearer s3cret';

const makeDeps = (overrides: Partial<RevenueCatDeps> = {}) => {
  const deps: RevenueCatDeps = {
    expectedAuthorization: SECRET,
    record: jest.fn().mockResolvedValue(undefined),
    transfer: jest.fn().mockResolvedValue(undefined),
    logError: jest.fn(),
    ...overrides,
  };
  return deps;
};

const event = (fields: Record<string, unknown>) => ({
  event: {
    app_user_id: USER,
    entitlement_ids: ['cookingapp_pro'],
    expiration_at_ms: 2_000,
    purchased_at_ms: 1_000,
    ...fields,
  },
});

describe('handleRevenueCatEvent', () => {
  it('refuses calls without the shared secret', async () => {
    const deps = makeDeps();
    expect((await handleRevenueCatEvent(null, event({ type: 'RENEWAL' }), deps)).status).toBe(401);
    expect(
      (await handleRevenueCatEvent('Bearer nope!', event({ type: 'RENEWAL' }), deps)).status,
    ).toBe(401);
    expect(deps.record).not.toHaveBeenCalled();
  });

  it('is not configured until the secret is set', async () => {
    const deps = makeDeps({ expectedAuthorization: null });
    expect((await handleRevenueCatEvent(SECRET, event({ type: 'RENEWAL' }), deps)).status).toBe(
      503,
    );
  });

  it('extends the subscription on a purchase, with the first payment', async () => {
    const deps = makeDeps();
    const reply = await handleRevenueCatEvent(SECRET, event({ type: 'INITIAL_PURCHASE' }), deps);

    expect(reply).toEqual({ status: 200, body: { outcome: 'extended' } });
    expect(deps.record).toHaveBeenCalledWith(USER, 'extend', new Date(2_000), new Date(1_000));
  });

  it('ends it on expiration and leaves a cancellation running to its end', async () => {
    const deps = makeDeps();
    await handleRevenueCatEvent(SECRET, event({ type: 'CANCELLATION' }), deps);
    expect(deps.record).not.toHaveBeenCalled();

    await handleRevenueCatEvent(SECRET, event({ type: 'EXPIRATION' }), deps);
    expect(deps.record).toHaveBeenCalledWith(USER, 'expire', new Date(2_000), null);
  });

  it('finds our user among the aliases and ignores RevenueCat-only ids', async () => {
    const deps = makeDeps();
    await handleRevenueCatEvent(
      SECRET,
      event({ type: 'RENEWAL', app_user_id: '$RCAnonymousID:abc', aliases: [OTHER] }),
      deps,
    );
    expect(deps.record).toHaveBeenCalledWith(OTHER, 'extend', expect.any(Date), expect.any(Date));

    const reply = await handleRevenueCatEvent(
      SECRET,
      event({ type: 'RENEWAL', app_user_id: '$RCAnonymousID:abc' }),
      makeDeps(),
    );
    expect(reply.body).toEqual({ outcome: 'ignored' });
  });

  it('ignores another entitlement and answers the test event', async () => {
    const deps = makeDeps();
    await handleRevenueCatEvent(
      SECRET,
      event({ type: 'RENEWAL', entitlement_ids: ['other'] }),
      deps,
    );
    expect((await handleRevenueCatEvent(SECRET, event({ type: 'TEST' }), deps)).status).toBe(200);
    expect(deps.record).not.toHaveBeenCalled();
  });

  it('moves the subscription on a transfer', async () => {
    const deps = makeDeps();
    await handleRevenueCatEvent(
      SECRET,
      event({ type: 'TRANSFER', transferred_from: [USER], transferred_to: [OTHER] }),
      deps,
    );
    expect(deps.transfer).toHaveBeenCalledWith(USER, OTHER);
  });

  it('rejects a body without an event or a purchase without an end', async () => {
    const deps = makeDeps();
    expect((await handleRevenueCatEvent(SECRET, {}, deps)).status).toBe(400);
    expect(
      (
        await handleRevenueCatEvent(
          SECRET,
          event({ type: 'RENEWAL', expiration_at_ms: null }),
          deps,
        )
      ).status,
    ).toBe(400);
  });
});
