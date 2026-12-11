// Raw values from docs/09-design-system.md. Private to src/shared/ui/styles: components read the
// semantic theme, never this file.

export const palette = {
  white: '#FFFFFF',
  ink: '#2A2320',
  inkMuted: '#6B5D52',
  blue: '#2B4C8C',
  bluePressed: '#223D70',
  purple: '#5E3C8F',
  walnut: '#8A4F1D',
  green: '#2E6B4A',
  red: '#A63D2F',
  rule: '#EEEAE2',
  track: '#ECE7DD',
  paperShadow: '#E2DCD1',
  // C3 «Завжди є вдома»: a warm panel on the white page.
  blueOnInk: '#AFC3EA',
} as const;

// `ink` (#2A2320) and `blue` (#2B4C8C) as RGB, for translucent fills.
const INK_RGB = '42, 35, 32';
const BLUE_RGB = '43, 76, 140';
// `purple` (#5E3C8F) and `walnut` (#8A4F1D), the second and third dish inks.
const PURPLE_RGB = '94, 60, 143';
const WALNUT_RGB = '138, 79, 29';
const WHITE_RGB = '255, 255, 255';

export const alpha = {
  scrim: `rgba(${INK_RGB}, 0.4)`,
  // C1 «Не знаю, що хочу»: the shade that darkens the bottom of a photo under white text.
  photoShadeTop: `rgba(${INK_RGB}, 0)`,
  photoShadeBottom: `rgba(${INK_RGB}, 0.9)`,
  glassFillTop: `rgba(${WHITE_RGB}, 0.62)`,
  glassFillBottom: `rgba(${WHITE_RGB}, 0.38)`,
  glassEdge: `rgba(${WHITE_RGB}, 0.8)`,
  glassHighlight: `rgba(${WHITE_RGB}, 0.95)`,
  glassInnerShade: `rgba(${INK_RGB}, 0.06)`,
  glassShadowFar: `rgba(${INK_RGB}, 0.16)`,
  glassShadowNear: `rgba(${INK_RGB}, 0.1)`,
  lensTintTop: `rgba(${BLUE_RGB}, 0.1)`,
  lensTintBottom: `rgba(${BLUE_RGB}, 0.18)`,
  lensEdge: `rgba(${BLUE_RGB}, 0.1)`,
  lensHighlight: `rgba(${WHITE_RGB}, 0.85)`,
  // B1 · «Почати готування»: the fill of a white-outlined process icon on the blue card.
  onAccentTint: `rgba(${WHITE_RGB}, 0.24)`,
  // E2 «Додати фото», E3 «Маєш готовий список?»: a faint blue under a blue outline.
  accentTint: `rgba(${BLUE_RGB}, 0.06)`,
  // E4 timer settings, E3 the parsed parts of «борошно — 200 г»: a light blue that reads as a fill.
  accentSoft: `rgba(${BLUE_RGB}, 0.12)`,
  // E4 · the lines between the rows of the timer block, on `accentSoft`.
  accentRule: `rgba(${BLUE_RGB}, 0.18)`,
  // The soft ring around a field while it is being typed in.
  accentRing: `rgba(${BLUE_RGB}, 0.14)`,
  // C3 · вхід: a path card tinted with its dish ink, and its shadow in the same ink.
  purpleTint: `rgba(${PURPLE_RGB}, 0.06)`,
  walnutTint: `rgba(${WALNUT_RGB}, 0.06)`,
  blueShadow: `rgba(${BLUE_RGB}, 0.35)`,
  purpleShadow: `rgba(${PURPLE_RGB}, 0.35)`,
  walnutShadow: `rgba(${WALNUT_RGB}, 0.35)`,
} as const;

export const scale = {
  space: {
    s2: 2,
    s4: 4,
    s6: 6,
    s8: 8,
    s10: 10,
    s12: 12,
    s14: 14,
    s16: 16,
    s20: 20,
    s24: 24,
    s32: 32,
    s40: 40,
    s48: 48,
  },
  radius: { sm: 6, md: 12, lg: 28, full: 9999 },
  borderWidth: { hairline: 1, regular: 1.5 },
  hitSlop: { sm: 4, md: 8, lg: 12 },
  opacity: { pressed: 0.85, disabled: 0.5 },
  durations: { fast: 120, normal: 220, slow: 400 },
} as const;

// Family names are the keys the fonts are registered under with expo-font.
export const fontFamilies = {
  literataRegular: 'Literata-Regular',
  literataSemiBold: 'Literata-SemiBold',
  literataBold: 'Literata-Bold',
  literataItalic: 'Literata-Italic',
  caveatMedium: 'Caveat-Medium',
  caveatBold: 'Caveat-Bold',
} as const;
