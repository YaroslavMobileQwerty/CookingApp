import { StyleSheet } from 'react-native-unistyles';

import type { AppTheme } from '~/shared/ui/styles/theme';

import type { TextVariant } from './types';

// Literata sits low in its line box: text is lifted by about 0.11 of its size, at least 1 pt.
const OPTICAL_LIFT_RATIO = 0.11;
const OPTICAL_LIFT_MIN = 1;

// Layouts are checked up to 130 % text size (docs/09-design-system.md, «Доступність»).
export const MAX_FONT_SIZE_MULTIPLIER = 1.3;

export const TEXT_VARIANTS = [
  'display',
  'titleXl',
  'titleLg',
  'heading',
  'titleMd',
  'titleSm',
  'noteLg',
  'note',
  'noteSm',
  'noteXs',
  'bodyLg',
  'body',
  'bodySm',
  'caption',
  'meta',
  'overline',
  'micro',
  'button',
  'buttonSm',
  'tag',
  'timerLg',
  'timerSm',
  'timerXs',
  'primerClock',
] as const satisfies readonly (keyof AppTheme['typography'])[];

export const HAND_VARIANTS = [
  'display',
  'titleXl',
  'titleLg',
  'heading',
  'titleMd',
  'titleSm',
  'noteLg',
  'note',
  'noteSm',
  'noteXs',
] as const satisfies readonly (keyof AppTheme['typography'])[];

const liftFor = (fontSize: number) =>
  Math.max(OPTICAL_LIFT_MIN, Math.round(fontSize * OPTICAL_LIFT_RATIO * 10) / 10);

// How far the highest glyph of the shipped languages (À, Ô, Й) reaches above the bottom of its
// line box, as a share of the font size: the font's descent plus the glyph's height.
const HAND_GLYPH_REACH = 1.19; // Caveat: 0.30 + 0.89
const TEXT_GLYPH_REACH = 1.27; // Literata: 0.31 + 0.96

// A line box shorter than the font's own line keeps the descent and drops the top, so iOS clipped
// the tops of letters where the mock-ups' CSS lets them overflow. The text box grows upward by the
// missing room, counted at the largest allowed text size, and a negative margin of the same size
// keeps the layout on the documented line height.
const glyphRoomFor = (variant: TextVariant, typography: AppTheme['typography']) => {
  const { fontSize, lineHeight } = typography[variant];
  const reach = (HAND_VARIANTS as readonly TextVariant[]).includes(variant)
    ? HAND_GLYPH_REACH
    : TEXT_GLYPH_REACH;
  return Math.max(0, Math.ceil((fontSize * reach - lineHeight) * MAX_FONT_SIZE_MULTIPLIER));
};

// Caveat leans to the right: the last letter of a line («ь», «и») reaches past the text box, and
// iOS cut it off at the edge. Handwritten text gets that much room on both sides, taken back by a
// negative margin, so its place in the layout stays as documented.
const HAND_SIDE_REACH = 0.12;

const sideRoomFor = (variant: TextVariant, typography: AppTheme['typography']) =>
  (HAND_VARIANTS as readonly TextVariant[]).includes(variant)
    ? Math.ceil(typography[variant].fontSize * HAND_SIDE_REACH * MAX_FONT_SIZE_MULTIPLIER)
    : 0;

const styles = StyleSheet.create(theme => ({
  text: {
    color: theme.colors.text.primary,
    includeFontPadding: false,
    variants: {
      variant: theme.typography,
      weight: {
        regular: {},
        semibold: { fontFamily: theme.fonts.textSemiBold },
        bold: { fontFamily: theme.fonts.textBold },
      },
      tone: {
        primary: { color: theme.colors.text.primary },
        secondary: { color: theme.colors.text.secondary },
        accent: { color: theme.colors.text.accent },
        onAccent: { color: theme.colors.text.onAccent },
        onInverse: { color: theme.colors.text.onInverse },
        accentOnInverse: { color: theme.colors.text.accentOnInverse },
        success: { color: theme.colors.text.success },
        danger: { color: theme.colors.text.danger },
        inkFirst: { color: theme.colors.recipe.first },
        inkSecond: { color: theme.colors.recipe.second },
        inkThird: { color: theme.colors.recipe.third },
        inkNone: { color: theme.colors.recipe.none },
      },
      isCentered: {
        true: { textAlign: 'center' },
        false: {},
      },
      isStruckThrough: {
        true: { textDecorationLine: 'line-through' },
        false: {},
      },
      isLifted: {
        true: {},
        false: {},
      },
    },
    compoundVariants: [
      // Handwritten variants have one heavy face: any weight means Caveat Bold.
      ...HAND_VARIANTS.flatMap(variant =>
        (['semibold', 'bold'] as const).map(weight => ({
          variant,
          weight,
          styles: { fontFamily: theme.fonts.handBold },
        })),
      ),
      ...TEXT_VARIANTS.map(variant => ({
        variant,
        room: glyphRoomFor(variant, theme.typography),
        side: sideRoomFor(variant, theme.typography),
      }))
        .filter(({ room, side }) => room > 0 || side > 0)
        .map(({ variant, room, side }) => ({
          variant,
          styles: {
            ...(room > 0 ? { paddingTop: room, marginTop: -room } : {}),
            ...(side > 0 ? { paddingHorizontal: side, marginHorizontal: -side } : {}),
          },
        })),
      ...TEXT_VARIANTS.map(variant => ({
        variant,
        isLifted: true,
        styles: { transform: [{ translateY: -liftFor(theme.typography[variant].fontSize) }] },
      })),
    ],
  },
}));

export default styles;
