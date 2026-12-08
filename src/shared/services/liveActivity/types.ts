// One timer as the Live Activity draws it.
export interface CookingActivityTimer {
  label: string;
  // The dish; null for a quick timer.
  dish: string | null;
  // The process. It names the icon's layers in the widget's asset catalog:
  // `process-<icon>-fill` and `process-<icon>-line` (plugins/withLiveActivityAssets.js).
  icon: string;
  // The icon has a detail drawn over its fill: `process-<icon>-detail`.
  hasDetail: boolean;
  // The dish's ink, as hex.
  ink: string;
  startedAt: number;
  endsAt: number;
  isRinging: boolean;
}

// What the Live Activity draws. It crosses to the widget process as JSON, so every value is
// plain: times in ms, colours as hex from the theme, copy already translated.
export interface CookingActivityProps {
  // In the order they end, the first one first; never empty, at most `MAX_TIMERS`.
  timers: CookingActivityTimer[];
  // «Омлет зі шпинатом · крок 4 з 6»: the step the cook is on; null when there is none.
  header: string | null;
  // «Пора зняти».
  ringingText: string;
  // «+2»: the timers that did not fit; null when all are shown.
  moreText: string | null;
  colors: {
    background: string;
    text: string;
    secondary: string;
    // The outline of a process icon.
    stroke: string;
    // An icon on a circle filled with the dish's ink: a timer that rang.
    onInk: string;
    // Text, rings and icons on the Dynamic Island, which is always black: the dish inks are too
    // dark for it.
    onIsland: string;
    onIslandMuted: string;
    // Hides the time the system writes inside a timer ring.
    clear: string;
  };
  // The fonts the widget target carries (plugins/withLiveActivityAssets.js).
  fonts: { text: string; textBold: string; hand: string };
  // Sizes in points, from the theme: the layout runs apart from the app and cannot read it.
  metrics: {
    paddingX: number;
    paddingY: number;
    gap: number;
    // Between two timers standing side by side.
    gapTile: number;
    gapSm: number;
    // A timer on the lock screen.
    ring: number;
    glyph: number;
    header: number;
    time: number;
    label: number;
    // One timer alone on the lock screen.
    timeLg: number;
    labelLg: number;
    timeWidthLg: number;
    // The expanded island: the first timer.
    islandRing: number;
    islandGlyph: number;
    islandCaption: number;
    islandLabel: number;
    islandTime: number;
    // The compact island, and the other timers of the expanded one.
    islandRingSm: number;
    islandGlyphSm: number;
    islandBell: number;
    islandTimeSm: number;
    // The room a counting time gets: the system's timer text is as wide as it is let.
    islandTimeWidth: number;
    islandTimeWidthSm: number;
  };
}

export interface CookingActivityHandle {
  update: (props: CookingActivityProps, staleDate?: Date) => Promise<void>;
  end: (dismissalPolicy: 'immediate') => Promise<void>;
}

export interface CookingActivityFactory {
  start: (props: CookingActivityProps, url: string, staleDate?: Date) => CookingActivityHandle;
  getInstances: () => CookingActivityHandle[];
}
