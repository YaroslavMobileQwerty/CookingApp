import type { ProcessGroup } from '~/domain/cooking/process';
import type { LiveActivityView } from '~/domain/cooking/view';
import i18n from '~/shared/i18n';
import { reportError } from '~/shared/services/crashReporting';
import { paperTheme } from '~/shared/ui/styles/theme';

import { createCookingActivity } from './CookingActivity';
import type { CookingActivityFactory, CookingActivityHandle, CookingActivityProps } from './types';

export type { CookingActivityProps } from './types';

// F9 · «Live Activity iOS» (docs/06-interactions/F-cooking.md). The cooking store calls
// `syncLiveActivity` after every change to the session (step 4 in cooking-engine.mdc): the
// activity starts with the first timer, shows the timers that run and ends with the session.
// Nothing here throws into the store. On Android the factory is null and every call is a no-op.

// The icons that have a detail drawn over their fill (the clock's hands): a third layer in the
// widget's asset catalog. Kept in step with `src/widgets/ProcessIcon/icons.ts` by its test.
const ICONS_WITH_DETAIL: ReadonlySet<ProcessGroup> = new Set(['other']);

// A tap opens F2 with the timers block open; `source` lets the app tell the tap apart.
export const LIVE_ACTIVITY_SOURCE = 'live_activity';
export const liveActivityUrl = (sessionId: string) =>
  `cookingapp://cook/${sessionId}?expanded=1&source=${LIVE_ACTIVITY_SOURCE}`;

export const isLiveActivityUrl = (url: string | null | undefined): boolean =>
  Boolean(url?.includes(`source=${LIVE_ACTIVITY_SOURCE}`));

// The lock screen fits three timers side by side; with more, «+N» counts the rest.
const MAX_TIMERS = 3;

// What the activity draws, with the copy in the current language.
export const cookingActivityProps = (view: LiveActivityView): CookingActivityProps => {
  const { colors, fonts, metrics, space, typography } = paperTheme;
  const shown = view.timers.slice(0, MAX_TIMERS);
  const more = view.timers.length - shown.length;
  return {
    timers: shown.map(timer => ({
      label: timer.label,
      dish: timer.dish ?? null,
      icon: timer.process,
      hasDetail: ICONS_WITH_DETAIL.has(timer.process),
      ink: colors.recipe[timer.ink],
      startedAt: timer.startedAt,
      endsAt: timer.endsAt,
      isRinging: timer.isRinging,
    })),
    // The same words as the notification's second line (the F9 mock-up).
    header: view.step
      ? i18n.t('cooking.notification.timerBody', {
          recipe: view.step.dish,
          index: view.step.index,
          total: view.step.total,
        })
      : null,
    ringingText: i18n.t('cooking.liveActivity.ringing'),
    moreText: more > 0 ? i18n.t('cooking.liveActivity.more', { count: more }) : null,
    colors: {
      background: colors.background.paper,
      text: colors.text.primary,
      secondary: colors.text.secondary,
      stroke: colors.icon.stroke,
      onInk: colors.icon.onFill,
      onIsland: colors.text.onInverse,
      onIslandMuted: colors.text.accentOnInverse,
      // The paper colour with no opacity.
      clear: `${colors.background.paper}00`,
    },
    fonts: { text: fonts.text, textBold: fonts.textBold, hand: fonts.hand },
    metrics: {
      paddingX: space.s14,
      paddingY: space.s12,
      gap: space.s8,
      gapTile: space.s6,
      gapSm: space.s2,
      ring: space.s48,
      glyph: metrics.timerChipInner,
      header: typography.tag.fontSize,
      time: typography.timerSm.fontSize,
      label: typography.noteXs.fontSize,
      timeLg: typography.titleSm.fontSize,
      labelLg: typography.noteLg.fontSize,
      // Room for «1:05:00» in that size.
      timeWidthLg: metrics.stepIcon,
      islandRing: metrics.timerChip,
      islandGlyph: metrics.timerChipInner,
      islandCaption: typography.meta.fontSize,
      islandLabel: typography.bodyLg.fontSize,
      islandTime: typography.timerLg.fontSize,
      islandRingSm: metrics.control,
      islandGlyphSm: metrics.iconButtonSmGlyph,
      islandBell: space.s14,
      islandTimeSm: typography.timerSm.fontSize,
      islandTimeWidth: metrics.timerRing,
      islandTimeWidthSm: space.s48,
    },
  };
};

let factory: CookingActivityFactory | null | undefined;
let current: CookingActivityHandle | null = null;
let shown: string | null = null;
let hasAdopted = false;
// The system refused to start one (Live Activities turned off in Settings): no new tries, and
// no new reports, until the session ends.
let isRefused = false;

const getFactory = (): CookingActivityFactory | null => {
  if (factory !== undefined) return factory;
  try {
    factory = createCookingActivity();
  } catch (error) {
    reportError(error, 'liveActivity.create');
    factory = null;
  }
  return factory;
};

const report = (context: string) => (error: unknown) =>
  reportError(error, `liveActivity.${context}`);

// After the app was killed its activity stays on the lock screen: the first sync takes it over
// and ends any extra one.
const adopt = (activities: CookingActivityFactory) => {
  if (hasAdopted) return;
  hasAdopted = true;
  const [first, ...rest] = activities.getInstances();
  current = first ?? null;
  rest.forEach(extra => extra.end('immediate').catch(report('endExtra')));
};

const end = () => {
  const ending = current;
  current = null;
  shown = null;
  isRefused = false;
  ending?.end('immediate').catch(report('end'));
};

// `props` null: no timer runs or the session closed, so the activity goes away.
export const syncLiveActivity = (props: CookingActivityProps | null, sessionId: string | null) => {
  const activities = getFactory();
  if (!activities) return;
  try {
    adopt(activities);
    if (!props || !sessionId) {
      end();
      return;
    }
    const key = JSON.stringify(props);
    if (key === shown || isRefused) return;
    // When the next timer ends the system marks the activity stale and draws it again: the
    // layout then shows «Пора зняти» for it, with the app asleep.
    const next = props.timers.find(timer => !timer.isRinging);
    const staleDate = next ? new Date(next.endsAt) : undefined;
    if (current) {
      current.update(props, staleDate).catch(report('update'));
    } else {
      current = activities.start(props, liveActivityUrl(sessionId), staleDate);
    }
    shown = key;
  } catch (error) {
    isRefused = !current;
    reportError(error, 'liveActivity.sync');
  }
};

// Tests only: forget the activity and the factory.
export const resetLiveActivityForTests = () => {
  factory = undefined;
  current = null;
  shown = null;
  hasAdopted = false;
  isRefused = false;
};
