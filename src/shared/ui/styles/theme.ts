import { alpha, fontFamilies, palette, scale } from './tokens';

// Semantic theme from docs/09-design-system.md. A new token goes here and into that document; a
// new token group needs the user's agreement first.

const colors = {
  background: {
    paper: palette.white,
    rule: palette.rule,
  },
  surface: {
    card: palette.white,
    accent: palette.blue,
  },
  text: {
    primary: palette.ink,
    secondary: palette.inkMuted,
    accent: palette.blue,
    onAccent: palette.white,
    success: palette.green,
    danger: palette.red,
  },
  border: {
    strong: palette.ink,
    muted: palette.inkMuted,
    accent: palette.blue,
    rule: palette.rule,
  },
  fill: {
    accent: palette.blue,
    accentPressed: palette.bluePressed,
    success: palette.green,
    track: palette.track,
    disabled: palette.paperShadow,
    done: palette.ink,
  },
  icon: {
    stroke: palette.ink,
    fill: palette.blue,
    onFill: palette.white,
  },
  shadow: {
    paper: palette.paperShadow,
    ink: palette.ink,
  },
  overlay: {
    scrim: alpha.scrim,
  },
  // Dish ink: each recipe in a cooking session writes in its own colour, by its place.
  recipe: {
    first: palette.blue,
    second: palette.purple,
    third: palette.walnut,
    none: palette.ink,
  },
} as const;

const fonts = {
  text: fontFamilies.literataRegular,
  textSemiBold: fontFamilies.literataSemiBold,
  textBold: fontFamilies.literataBold,
  textItalic: fontFamilies.literataItalic,
  hand: fontFamilies.caveatMedium,
  handBold: fontFamilies.caveatBold,
} as const;

const TABULAR_NUMS: ['tabular-nums'] = ['tabular-nums'];

const typography = {
  display: { fontFamily: fonts.handBold, fontSize: 64, lineHeight: 64 },
  titleXl: { fontFamily: fonts.handBold, fontSize: 44, lineHeight: 44 },
  titleLg: { fontFamily: fonts.handBold, fontSize: 40, lineHeight: 40 },
  titleMd: { fontFamily: fonts.handBold, fontSize: 27, lineHeight: 28 },
  titleSm: { fontFamily: fonts.handBold, fontSize: 26, lineHeight: 28 },
  noteLg: { fontFamily: fonts.hand, fontSize: 22, lineHeight: 24 },
  note: { fontFamily: fonts.hand, fontSize: 20, lineHeight: 24 },
  noteSm: { fontFamily: fonts.hand, fontSize: 19, lineHeight: 20 },
  noteXs: { fontFamily: fonts.hand, fontSize: 16, lineHeight: 14 },
  bodyLg: { fontFamily: fonts.text, fontSize: 17, lineHeight: 25 },
  body: { fontFamily: fonts.text, fontSize: 16, lineHeight: 23 },
  bodySm: { fontFamily: fonts.text, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.text, fontSize: 14, lineHeight: 20 },
  meta: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18 },
  // 0.08em of 12 pt.
  overline: {
    fontFamily: fonts.text,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.96,
    textTransform: 'uppercase',
  },
  micro: { fontFamily: fonts.text, fontSize: 11, lineHeight: 14 },
  button: { fontFamily: fonts.textBold, fontSize: 17, lineHeight: 22 },
  tag: { fontFamily: fonts.textBold, fontSize: 12, lineHeight: 16 },
  timerLg: { fontFamily: fonts.textBold, fontSize: 22, lineHeight: 26, fontVariant: TABULAR_NUMS },
  timerSm: { fontFamily: fonts.textBold, fontSize: 15, lineHeight: 16, fontVariant: TABULAR_NUMS },
} as const;

const metrics = {
  touchMin: 44,
  buttonLg: 56,
  buttonMd: 44,
  timerRing: 72,
  timerRingInner: 60,
  timerChip: 44,
  timerChipRing: 34,
  timerChipInner: 27,
  timerColumns: 3,
  timerGap: 8,
  stepIcon: 124,
  stepIconGlyph: 78,
  progressDot: 8,
  progressDotActiveWidth: 20,
  ruleStep: 32,
  cookingHeader: 168,
} as const;

const shadows = {
  paper: `0 3px 0 ${colors.shadow.paper}`,
  ink: `0 3px 0 ${colors.shadow.ink}`,
} as const;

// Liquid-glass tab bar (docs/09-design-system.md, «Нижня панель»). Values come from the approved
// mock-up, where the blur is CSS `blur(18px) saturate(1.8)`.
const glass = {
  fillTop: alpha.glassFillTop,
  fillBottom: alpha.glassFillBottom,
  edge: alpha.glassEdge,
  highlight: alpha.glassHighlight,
  blurRadius: 18,
  saturation: 1.8,
  shadow: `0 10px 28px ${alpha.glassShadowFar}, 0 1px 3px ${alpha.glassShadowNear}`,
  innerShade: alpha.glassInnerShade,
  lensTintTop: alpha.lensTintTop,
  lensTintBottom: alpha.lensTintBottom,
  lensEdge: alpha.lensEdge,
  lensHighlight: alpha.lensHighlight,
} as const;

const easing = {
  standard: [0.2, 0, 0, 1],
  overshoot: [0.2, 0.9, 0.3, 1.15],
} as const;

export const paperTheme = {
  colors,
  fonts,
  typography,
  space: scale.space,
  radius: scale.radius,
  borderWidth: scale.borderWidth,
  hitSlop: scale.hitSlop,
  opacity: scale.opacity,
  durations: scale.durations,
  easing,
  metrics,
  shadows,
  glass,
} as const;

export type AppTheme = typeof paperTheme;
