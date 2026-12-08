import {
  Circle,
  HStack,
  Image,
  ProgressView,
  Spacer,
  Text,
  VStack,
  ZStack,
} from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  progressViewStyle,
  resizable,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

import type { CookingActivityFactory, CookingActivityProps, CookingActivityTimer } from './types';

// F9 · «Live Activity iOS» (docs/06-interactions/F-cooking.md), drawn as the F9 mock-up: the
// timers of the session as the timers block shows them — a ring in the ink of its dish that
// empties, the app's process icon in it, the time and the name in the hand font.
// The lock screen: the step the cook is on, then one timer as a wide row or two and three side
// by side. The Dynamic Island shows the timer that ends first and, opened, the rest under it.
// Light, as docs/09-design-system.md asks; on the island, which is black, rings and text are
// white.
//
// The 'widget' directive turns this function into a string that the widget process runs on its
// own: it may use only its arguments and the Expo UI components and modifiers, nothing else from
// this file or the app. The system counts each time down from `endsAt`; when the next timer
// ends, with the app asleep, it draws the activity again and that timer shows «Пора зняти».
// The string is made by the expo-widgets Babel plugin. A Metro started before expo-widgets was
// installed never runs it, and the native side then rejects a function: restart it with --clear.
// The icons (`process-<icon>-fill`, `-line`, `-detail`) and the fonts are in the widget target:
// plugins/withLiveActivityAssets.js puts them there, so a change to either needs a new build.
function CookingActivityLayout(props: CookingActivityProps, environment: LiveActivityEnvironment) {
  'widget';
  const { colors, fonts, metrics, timers } = props;
  const now = Date.now();
  // The timer the stale date was set for: the first one the app left counting.
  const next = timers.find(timer => !timer.isRinging);
  const isRung = (timer: CookingActivityTimer) =>
    timer.isRinging || now >= timer.endsAt || (environment.isStale === true && timer === next);
  const first = timers[0] ?? null;
  const counting = timers.find(timer => !isRung(timer)) ?? null;
  const interval = (timer: CookingActivityTimer) => ({
    lower: new Date(timer.startedAt),
    upper: new Date(timer.endsAt),
  });

  // One layer of a process icon: a template image the layout tints.
  const layer = (timer: CookingActivityTimer, name: string, size: number, color: string) => (
    <Image
      assetName={`process-${timer.icon}-${name}`}
      modifiers={[resizable(), frame({ width: size, height: size }), foregroundStyle(color)]}
    />
  );

  // A timer's circle. Counting: a ring in `color` that empties, the icon in it with `fill` inside
  // its outline. Rung: the circle filled with `color`, the icon in `onColor`.
  const ring = (
    timer: CookingActivityTimer,
    size: number,
    glyph: number,
    paint: { color: string; fill: string; line: string; onFill: string; onColor: string },
  ) =>
    isRung(timer) ? (
      <ZStack>
        <Circle modifiers={[foregroundStyle(paint.color), frame({ width: size, height: size })]} />
        {layer(timer, 'fill', glyph, paint.onColor)}
        {layer(timer, 'line', glyph, paint.onColor)}
        {timer.hasDetail ? layer(timer, 'detail', glyph, paint.color) : null}
      </ZStack>
    ) : (
      <ZStack>
        <ProgressView
          timerInterval={interval(timer)}
          countsDown
          modifiers={[
            progressViewStyle('circular'),
            tint(paint.color),
            // The system writes the time inside the ring; this takes its colour away.
            foregroundStyle(colors.clear),
            frame({ width: size, height: size }),
          ]}
        />
        {layer(timer, 'fill', glyph, paint.fill)}
        {layer(timer, 'line', glyph, paint.line)}
        {timer.hasDetail ? layer(timer, 'detail', glyph, paint.onFill) : null}
      </ZStack>
    );

  const onPaper = (timer: CookingActivityTimer) => ({
    color: timer.ink,
    fill: timer.ink,
    line: colors.stroke,
    onFill: colors.onInk,
    onColor: colors.onInk,
  });
  const onIsland = {
    color: colors.onIsland,
    fill: colors.onIsland,
    line: colors.onIsland,
    onFill: colors.text,
    onColor: colors.text,
  };

  // The time left, or «Пора зняти». `width`: the room a counting time gets; the system's timer
  // text takes all it is offered.
  const time = (
    timer: CookingActivityTimer,
    look: { family?: string; size: number; color: string; rung: string },
    alignment: 'center' | 'trailing',
    width?: number,
  ) =>
    isRung(timer) ? (
      <Text
        modifiers={[
          font({ family: look.family, size: look.size, weight: 'bold' }),
          foregroundStyle(look.rung),
          lineLimit(1),
        ]}
      >
        {props.ringingText}
      </Text>
    ) : (
      <Text
        timerInterval={interval(timer)}
        countsDown
        modifiers={[
          font({ family: look.family, size: look.size, weight: 'bold' }),
          monospacedDigit(),
          foregroundStyle(look.color),
          multilineTextAlignment(alignment),
          ...(width ? [frame({ maxWidth: width, alignment })] : []),
        ]}
      />
    );

  const label = (timer: CookingActivityTimer, size: number) => (
    <Text
      modifiers={[font({ family: fonts.hand, size }), foregroundStyle(timer.ink), lineLimit(1)]}
    >
      {timer.label}
    </Text>
  );

  const more = (color: string, family?: string) =>
    props.moreText ? (
      <Text modifiers={[font({ family, size: metrics.header }), foregroundStyle(color)]}>
        {props.moreText}
      </Text>
    ) : null;

  // The lock screen.
  const banner = first ? (
    <VStack
      alignment="leading"
      spacing={metrics.gap}
      modifiers={[
        padding({ horizontal: metrics.paddingX, vertical: metrics.paddingY }),
        activityBackgroundTint(colors.background),
      ]}
    >
      {props.header || props.moreText ? (
        <HStack spacing={metrics.gap}>
          {props.header ? (
            <Text
              modifiers={[
                font({ family: fonts.text, size: metrics.header }),
                foregroundStyle(colors.secondary),
                lineLimit(1),
              ]}
            >
              {props.header}
            </Text>
          ) : null}
          <Spacer />
          {more(colors.secondary, fonts.text)}
        </HStack>
      ) : null}
      {timers.length === 1 ? (
        <HStack spacing={metrics.gap}>
          {ring(first, metrics.ring, metrics.glyph, onPaper(first))}
          {label(first, metrics.labelLg)}
          <Spacer />
          {time(
            first,
            { family: fonts.textBold, size: metrics.timeLg, color: colors.text, rung: first.ink },
            'trailing',
            metrics.timeWidthLg,
          )}
        </HStack>
      ) : (
        <HStack spacing={metrics.gapTile}>
          {timers.map((timer, index) => (
            <VStack key={index} spacing={metrics.gapSm} modifiers={[frame({ maxWidth: Infinity })]}>
              {ring(timer, metrics.ring, metrics.glyph, onPaper(timer))}
              {time(
                timer,
                { family: fonts.textBold, size: metrics.time, color: colors.text, rung: timer.ink },
                'center',
              )}
              {label(timer, metrics.label)}
            </VStack>
          ))}
        </HStack>
      )}
    </VStack>
  ) : null;

  // The island, closed: the timer that ends first as a ring that empties with its process icon,
  // and on the right the time of the nearest timer still counting. There is no room for «Пора
  // зняти», so a bell on a white circle stands for a timer that rang; when none counts, the
  // name of the first one stands on the right.
  const compactRing = first ? (
    isRung(first) ? (
      <ZStack>
        <Circle
          modifiers={[
            foregroundStyle(colors.onIsland),
            frame({ width: metrics.islandRingSm, height: metrics.islandRingSm }),
          ]}
        />
        <Image systemName="bell.fill" size={metrics.islandBell} color={colors.text} />
      </ZStack>
    ) : (
      ring(first, metrics.islandRingSm, metrics.islandGlyphSm, onIsland)
    )
  ) : null;
  const islandTime = { size: metrics.islandTimeSm, color: colors.onIsland, rung: colors.onIsland };
  // The first timer's name on the open island.
  const islandName = (timer: CookingActivityTimer) => (
    <Text
      modifiers={[
        font({ size: metrics.islandLabel, weight: 'semibold' }),
        foregroundStyle(colors.onIsland),
        lineLimit(1),
      ]}
    >
      {timer.label}
    </Text>
  );

  return {
    banner,
    compactLeading: compactRing,
    compactTrailing: counting ? (
      time(counting, islandTime, 'trailing', metrics.islandTimeWidthSm)
    ) : first ? (
      <Text
        modifiers={[
          font({ size: metrics.islandTimeSm, weight: 'semibold' }),
          foregroundStyle(colors.onIsland),
          lineLimit(1),
        ]}
      >
        {first.label}
      </Text>
    ) : null,
    minimal: compactRing,
    expandedLeading: first ? ring(first, metrics.islandRing, metrics.islandGlyph, onIsland) : null,
    expandedCenter: first ? (
      <VStack alignment="leading" spacing={metrics.gapSm}>
        {first.dish ? (
          <Text
            modifiers={[
              font({ size: metrics.islandCaption, weight: 'semibold' }),
              foregroundStyle(colors.onIslandMuted),
              lineLimit(1),
            ]}
          >
            {first.dish}
          </Text>
        ) : null}
        {isRung(first) ? (
          // «Пора зняти» is wider than the room beside the camera, where a time stands: it
          // shares the line of the name, in its size.
          <HStack spacing={metrics.gap}>
            {islandName(first)}
            <Spacer />
            {time(first, { ...islandTime, size: metrics.islandLabel }, 'trailing')}
          </HStack>
        ) : (
          islandName(first)
        )}
      </VStack>
    ) : null,
    expandedTrailing:
      first && !isRung(first)
        ? time(first, { ...islandTime, size: metrics.islandTime }, 'trailing')
        : null,
    expandedBottom:
      timers.length > 1 || props.moreText ? (
        <VStack alignment="leading" spacing={metrics.gap}>
          {timers.slice(1).map((timer, index) => (
            <HStack key={index} spacing={metrics.gap}>
              {ring(timer, metrics.islandRingSm, metrics.islandGlyphSm, onIsland)}
              <Text
                modifiers={[
                  font({ size: metrics.islandTimeSm, weight: 'semibold' }),
                  foregroundStyle(colors.onIsland),
                  lineLimit(1),
                ]}
              >
                {timer.label}
              </Text>
              <Spacer />
              {time(timer, islandTime, 'trailing', metrics.islandTimeWidth)}
            </HStack>
          ))}
          {more(colors.onIslandMuted)}
        </VStack>
      ) : null,
  };
}

export const createCookingActivity = (): CookingActivityFactory | null =>
  createLiveActivity<CookingActivityProps>('CookingTimers', CookingActivityLayout);
