import type { AnalyticsProvider, QueuedEvent } from '~/shared/services/analytics';

type AnalyticsModule = typeof import('~/shared/services/analytics');

// Each test gets fresh module state: an empty queue, no screen, a new storage.
const loadAnalytics = (): AnalyticsModule => {
  let loaded: AnalyticsModule | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual<AnalyticsModule>('~/shared/services/analytics');
  });
  if (!loaded) throw new Error('analytics did not load');
  return loaded;
};

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

const recordingProvider = () => {
  const events: QueuedEvent[] = [];
  const provider: AnalyticsProvider = { logEvent: event => void events.push(event) };
  return { events, provider };
};

describe('analytics', () => {
  it('sends an event with its properties and the global ones', async () => {
    const analytics = loadAnalytics();
    const { events, provider } = recordingProvider();
    analytics.setAnalyticsProvider(provider);

    analytics.track('sheet_dismissed', { sheet: 'sheet_filters' });
    await settle();

    expect(events).toHaveLength(1);
    const [event] = events;
    expect(event?.name).toBe('sheet_dismissed');
    expect(event?.occurredAt).toEqual(expect.any(Number));
    expect(event?.properties).toMatchObject({
      sheet: 'sheet_filters',
      is_guest: true,
      platform: 'ios',
      app_version: expect.any(String),
      locale: expect.any(String),
      anon_id: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      ),
    });
  });

  it('keeps one installation id for every event', async () => {
    const analytics = loadAnalytics();
    const { events, provider } = recordingProvider();
    analytics.setAnalyticsProvider(provider);

    analytics.track('sheet_dismissed', { sheet: 'sheet_filters' });
    analytics.track('sheet_dismissed', { sheet: 'sheet_sort' });
    await settle();

    expect(events[0]?.properties.anon_id).toBe(events[1]?.properties.anon_id);
  });

  it('queues events until there is a provider, then sends them in order', async () => {
    const analytics = loadAnalytics();
    analytics.setAnalyticsProvider(null);

    analytics.track('sheet_dismissed', { sheet: 'first' });
    analytics.track('sheet_dismissed', { sheet: 'second' });
    const { events, provider } = recordingProvider();
    analytics.setAnalyticsProvider(provider);
    await settle();

    expect(events.map(event => event.properties.sheet)).toEqual(['first', 'second']);
  });

  it('keeps an event the provider failed to take and retries it before newer ones', async () => {
    const analytics = loadAnalytics();
    const sent: QueuedEvent[] = [];
    let isFailing = true;
    analytics.setAnalyticsProvider({
      logEvent: async event => {
        if (isFailing) throw new Error('offline');
        sent.push(event);
      },
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    analytics.track('sheet_dismissed', { sheet: 'first' });
    await settle();
    isFailing = false;
    analytics.track('sheet_dismissed', { sheet: 'second' });
    await settle();

    expect(sent.map(event => event.properties.sheet)).toEqual(['first', 'second']);
    expect(warn).toHaveBeenCalledWith('[crashReporting] analytics.flush', expect.any(Error));
    warn.mockRestore();
  });

  it('keeps the newest events when the queue is full', async () => {
    const analytics = loadAnalytics();
    const { MAX_QUEUED_EVENTS } = jest.requireActual<
      typeof import('~/shared/services/analytics/queue')
    >('~/shared/services/analytics/queue');
    analytics.setAnalyticsProvider(null);

    for (let index = 0; index < MAX_QUEUED_EVENTS + 5; index += 1) {
      analytics.track('onboarding_slide_viewed', { index, method: 'swipe' });
    }
    const { events, provider } = recordingProvider();
    analytics.setAnalyticsProvider(provider);
    await settle();

    expect(events).toHaveLength(MAX_QUEUED_EVENTS);
    expect(events[0]?.properties.index).toBe(5);
  });

  it('never throws at its caller', () => {
    const analytics = loadAnalytics();
    analytics.setAnalyticsProvider({
      logEvent: () => {
        throw new Error('broken SDK');
      },
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    expect(() => analytics.track('sheet_dismissed', { sheet: 'sheet_filters' })).not.toThrow();
    warn.mockRestore();
  });

  it('adds the cooking session and auth state once their owners set them', async () => {
    const analytics = loadAnalytics();
    const { events, provider } = recordingProvider();
    analytics.setAnalyticsProvider(provider);

    analytics.setAnalyticsContext({ cookingSessionId: 'session-1', isGuest: false });
    analytics.track('sheet_dismissed', { sheet: 'sheet_filters' });
    await settle();

    expect(events[0]?.properties).toMatchObject({
      cooking_session_id: 'session-1',
      is_guest: false,
    });
  });

  describe('screens', () => {
    it('reports where each screen was reached from', async () => {
      const analytics = loadAnalytics();
      const { events, provider } = recordingProvider();
      analytics.setAnalyticsProvider(provider);

      analytics.trackScreenView('A1');
      analytics.trackScreenView('A2');
      await settle();

      expect(events.map(event => event.properties)).toEqual([
        expect.objectContaining({ screen: 'A1', source: analytics.LAUNCH_SOURCE }),
        expect.objectContaining({ screen: 'A2', source: 'A1' }),
      ]);
    });

    it('makes an open sheet the screen of every event until it closes', async () => {
      const analytics = loadAnalytics();
      const { events, provider } = recordingProvider();
      analytics.setAnalyticsProvider(provider);

      analytics.trackScreenView('C1');
      analytics.trackSheetOpened('sheet_filters');
      analytics.track('sheet_dismissed', { sheet: 'sheet_filters' });
      analytics.trackSheetClosed('sheet_filters');
      analytics.track('sheet_dismissed', { sheet: 'after' });
      await settle();

      expect(events.map(({ name, properties }) => [name, properties.screen])).toEqual([
        ['screen_viewed', 'C1'],
        ['screen_viewed', 'sheet_filters'],
        ['sheet_dismissed', 'sheet_filters'],
        ['sheet_dismissed', 'C1'],
      ]);
      expect(events[1]?.properties.source).toBe('C1');
    });
  });

  it('accepts only catalogue events with their documented properties', () => {
    const analytics = loadAnalytics();
    analytics.setAnalyticsProvider(null);

    // @ts-expect-error not an event in the catalogue
    analytics.track('button_tapped', { sheet: 'x' });
    // @ts-expect-error `sheet` is a string
    analytics.track('sheet_dismissed', { sheet: 1 });
    // @ts-expect-error `sheet` is required
    analytics.track('sheet_dismissed');
    // @ts-expect-error `method` is a closed list for this event
    analytics.track('onboarding_slide_viewed', { index: 0, method: 'tap' });
  });
});
