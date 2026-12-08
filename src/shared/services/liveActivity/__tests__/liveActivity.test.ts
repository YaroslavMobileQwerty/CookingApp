import { createLiveActivity } from 'expo-widgets';

import type { LiveActivityTimer, LiveActivityView } from '~/domain/cooking/view';
import i18n from '~/shared/i18n';
import {
  cookingActivityProps,
  isLiveActivityUrl,
  liveActivityUrl,
  resetLiveActivityForTests,
  syncLiveActivity,
} from '~/shared/services/liveActivity';
import { paperTheme } from '~/shared/ui/styles/theme';

jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const timer = (overrides: Partial<LiveActivityTimer> = {}): LiveActivityTimer => ({
  stepId: 'boil',
  label: 'макарони',
  dish: 'Паста',
  ink: 'second',
  process: 'pan',
  startedAt: 1000,
  endsAt: 601_000,
  isRinging: false,
  ...overrides,
});

const view = (overrides: Partial<LiveActivityView> = {}): LiveActivityView => ({
  timers: [timer()],
  step: { dish: 'Паста', index: 4, total: 6 },
  ...overrides,
});

const spies = () => {
  const activity = {
    update: jest.fn(() => Promise.resolve()),
    end: jest.fn(() => Promise.resolve()),
  };
  const factory = {
    start: jest.fn(() => activity),
    getInstances: jest.fn((): (typeof activity)[] => []),
  };
  jest.mocked(createLiveActivity).mockReturnValue(factory as never);
  return { activity, factory };
};

describe('services/liveActivity', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    resetLiveActivityForTests();
  });

  it('F9 · draws each timer with its process icon in its dish ink, under the step line', () => {
    const props = cookingActivityProps(
      view({ timers: [timer(), timer({ stepId: 'rest', process: 'other', dish: undefined })] }),
    );

    expect(props).toMatchObject({
      header: 'Паста · крок 4 з 6',
      ringingText: 'Пора зняти',
      moreText: null,
    });
    expect(props.timers).toEqual([
      {
        label: 'макарони',
        dish: 'Паста',
        icon: 'pan',
        hasDetail: false,
        ink: paperTheme.colors.recipe.second,
        startedAt: 1000,
        endsAt: 601_000,
        isRinging: false,
      },
      expect.objectContaining({ icon: 'other', hasDetail: true, dish: null }),
    ]);
    expect(props.colors.background).toBe(paperTheme.colors.background.paper);
    expect(props.fonts).toEqual({
      text: paperTheme.fonts.text,
      textBold: paperTheme.fonts.textBold,
      hand: paperTheme.fonts.hand,
    });
  });

  it('F9 · shows three timers and counts the rest as «+2»; no step line without a step', () => {
    const five = ['a', 'b', 'c', 'd', 'e'].map((stepId, index) =>
      timer({ stepId, endsAt: 601_000 + index }),
    );
    const props = cookingActivityProps(view({ timers: five, step: null }));

    expect(props.timers.map(shown => shown.endsAt)).toEqual([601_000, 601_001, 601_002]);
    expect(props.moreText).toBe('+2');
    expect(props.header).toBeNull();
  });

  it('starts with the first timer, linked to F2, and goes stale at the end', () => {
    const { factory } = spies();
    const props = cookingActivityProps(view());

    syncLiveActivity(props, 's1');

    expect(factory.start).toHaveBeenCalledWith(
      props,
      'cookingapp://cook/s1?expanded=1&source=live_activity',
      new Date(601_000),
    );
  });

  it('updates the same activity when the timer changes, and skips a copy it already shows', () => {
    const { activity, factory } = spies();
    const first = cookingActivityProps(view());

    syncLiveActivity(first, 's1');
    syncLiveActivity(first, 's1');
    const ringing = cookingActivityProps(view({ timers: [timer({ isRinging: true })] }));
    syncLiveActivity(ringing, 's1');

    expect(factory.start).toHaveBeenCalledTimes(1);
    expect(activity.update).toHaveBeenCalledTimes(1);
    expect(activity.update).toHaveBeenCalledWith(ringing, undefined);
  });

  it('ends at once when no timer runs or the session closes', () => {
    const { activity } = spies();

    syncLiveActivity(cookingActivityProps(view()), 's1');
    syncLiveActivity(null, null);
    syncLiveActivity(null, null);

    expect(activity.end).toHaveBeenCalledTimes(1);
    expect(activity.end).toHaveBeenCalledWith('immediate');
  });

  it('takes over the activity left by a killed app instead of starting another', () => {
    const { activity, factory } = spies();
    const extra = { update: jest.fn(), end: jest.fn(() => Promise.resolve()) };
    factory.getInstances.mockReturnValue([activity, extra]);

    syncLiveActivity(cookingActivityProps(view()), 's1');

    expect(factory.start).not.toHaveBeenCalled();
    expect(activity.update).toHaveBeenCalledTimes(1);
    expect(extra.end).toHaveBeenCalledWith('immediate');
  });

  it('stops trying once the system refuses, until the session ends', () => {
    const { factory } = spies();
    factory.start.mockImplementation(() => {
      throw new Error('Live Activities are turned off');
    });

    syncLiveActivity(cookingActivityProps(view()), 's1');
    syncLiveActivity(cookingActivityProps(view({ step: null })), 's1');

    expect(factory.start).toHaveBeenCalledTimes(1);
  });

  it('tells its own link apart', () => {
    expect(isLiveActivityUrl(liveActivityUrl('s1'))).toBe(true);
    expect(isLiveActivityUrl('cookingapp://recipe/r1')).toBe(false);
    expect(isLiveActivityUrl(null)).toBe(false);
  });
});
