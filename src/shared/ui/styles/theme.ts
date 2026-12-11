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
    inverse: palette.ink,
  },
  text: {
    primary: palette.ink,
    secondary: palette.inkMuted,
    accent: palette.blue,
    onAccent: palette.white,
    success: palette.green,
    // Errors and irreversible actions; on J1 also the red pen that marks the offer.
    danger: palette.red,
    onInverse: palette.white,
    accentOnInverse: palette.blueOnInk,
  },
  border: {
    strong: palette.ink,
    muted: palette.inkMuted,
    accent: palette.blue,
    rule: palette.rule,
    // E4 · a rule between rows on the light-blue timer block.
    accentRule: alpha.accentRule,
  },
  fill: {
    accent: palette.blue,
    accentPressed: palette.bluePressed,
    success: palette.green,
    track: palette.track,
    disabled: palette.paperShadow,
    done: palette.ink,
    leader: palette.paperShadow,
    // E8 · the row whose menu is open.
    selected: alpha.lensTintTop,
    handle: palette.inkMuted,
    accentTint: alpha.accentTint,
    accentSoft: alpha.accentSoft,
    // C3 · вхід: a path card tinted with its dish ink.
    // C3 · «Завжди є вдома»: a warm panel without a line around it.
    recipeFirstTint: alpha.accentTint,
    recipeSecondTint: alpha.purpleTint,
    recipeThirdTint: alpha.walnutTint,
  },
  icon: {
    stroke: palette.ink,
    fill: palette.blue,
    onFill: palette.white,
    // The fill under a white outline, when a process icon is drawn on the accent blue.
    onAccentTint: alpha.onAccentTint,
  },
  shadow: {
    paper: palette.paperShadow,
    ink: palette.ink,
    // C3 · вхід: the shadow of a path card, in its dish ink.
    recipeFirst: alpha.blueShadow,
    recipeSecond: alpha.purpleShadow,
    recipeThird: alpha.walnutShadow,
  },
  overlay: {
    scrim: alpha.scrim,
    photoShadeTop: alpha.photoShadeTop,
    photoShadeBottom: alpha.photoShadeBottom,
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
  heading: { fontFamily: fonts.handBold, fontSize: 34, lineHeight: 36 },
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
  buttonSm: { fontFamily: fonts.textBold, fontSize: 15, lineHeight: 22 },
  tag: { fontFamily: fonts.textBold, fontSize: 12, lineHeight: 16 },
  timerLg: { fontFamily: fonts.textBold, fontSize: 22, lineHeight: 26, fontVariant: TABULAR_NUMS },
  timerSm: { fontFamily: fonts.textBold, fontSize: 15, lineHeight: 16, fontVariant: TABULAR_NUMS },
  // The sample pills on B1, three in a row inside a card.
  timerXs: { fontFamily: fonts.textBold, fontSize: 13, lineHeight: 16, fontVariant: TABULAR_NUMS },
  // The lock-screen clock in the A5 sample notification.
  primerClock: { fontFamily: fonts.textSemiBold, fontSize: 60, lineHeight: 64 },
} as const;

const metrics = {
  touchMin: 44,
  buttonLg: 56,
  buttonMd: 44,
  onboardingButton: 160,
  primerIllustration: 330,
  primerAppIcon: 38,
  iconButtonSm: 32,
  iconButtonSmGlyph: 16,
  iconButtonXs: 28,
  iconButtonXsGlyph: 14,
  timerRing: 72,
  timerRingInner: 60,
  timerChip: 44,
  timerChipRing: 34,
  timerChipInner: 27,
  timerColumns: 3,
  timerGap: 8,
  stepIcon: 124,
  stepIconGlyph: 78,
  // F2 · a step photo stands where the big icon stands, with the icon small in its corner.
  stepPhoto: 250,
  stepPhotoBadge: 48,
  stepPhotoBadgeGlyph: 30,
  progressDot: 8,
  progressDotActiveWidth: 20,
  progressBar: 4,
  ruleStep: 32,
  cookingHeader: 168,
  field: 52,
  fieldMultiline: 104,
  fieldMultilineInput: 78,
  listItem: 56,
  control: 24,
  controlDot: 12,
  toggleWidth: 52,
  toggleHeight: 32,
  toggleKnob: 24,
  badge: 18,
  badgeDot: 10,
  sheetHandleWidth: 40,
  // Room a sheet's title leaves on its right for «×» (32 pt) and an 8 pt gap.
  sheetTitleInset: 40,
  sheetHandleHeight: 4,
  toast: 52,
  avatarSm: 26,
  avatar: 44,
  avatarLg: 76,
  stateIllustration: 120,
  stepperValueMin: 54,
  // `WheelPicker`: a row at 100 % text (it grows with the text up to 130 %), rows in view, and
  // the narrowest wheel.
  wheelRow: 44,
  wheelRows: 3,
  wheelWidth: 72,
  leaderStroke: 2,
  progressDotGap: 5,
  tag: 22,
  tabBar: 64,
  tabBarItem: 54,
  tabBarIcon: 22,
  tabBarIconStroke: 1.8,
  tabBarIconStrokeActive: 2.2,
  finishBadge: 96,
  finishBadgeGlyph: 48,
  ratingStar: 30,
  // F7 · the postcard lies on the page a little askew, in degrees.
  postcardTilt: -1.5,
  // F7 · a star on the postcard: smaller than the stars alone, so «приготовано з CookMore» fits.
  ratingStarCard: 24,
  photoThumb: 72,
  // A small recipe photo in a row: G1 «Рецепт» results, H1 «Нещодавно готували», H3 entries.
  photoThumbSm: 44,
  // H1 · a collection on the shelf: the card and its cover strip.
  collectionCard: 118,
  collectionCardCover: 56,
  // H1 · the hand-drawn stroke under the chosen tab: its height and line.
  bookTabUnderline: 6,
  bookTabUnderlineStroke: 2.4,
  // H3 · a star of the rating in an entry, and the photo of an open entry.
  ratingStarSm: 13,
  historyPhoto: 120,
  // I1 · a settings row on the notebook page.
  settingsRow: 58,
  // C1 · the «Не знаю, що хочу» photo card.
  discoverCard: 216,
  // B1 · the same card, lower, between «Почати готування» and the two buttons.
  discoverCardCompact: 112,
  // B1 · the live process icon in the corner of «Почати готування».
  homeStartIcon: 44,
  miniPanel: 60,
  miniPanelRing: 46,
  miniPanelRingInner: 36,
  // B1 · «Готуєш зараз» and the «Продовжити» cards.
  homeCookingRing: 64,
  homeCookingRingInner: 52,
  homeCard: 150,
  homeCardPhoto: 110,
  // G2 · the photo across the top of a recipe card (variant Б1).
  recipePickPhoto: 132,
  // Editor covers and step photos are cropped to 4:3 (E2, E4).
  photoAspect: 4 / 3,
  // E2 · the cover tile left of «Назва» and «Опис».
  photoTile: 104,
  // E3 · the amount and unit boxes of an ingredient row.
  ingredientAmount: 52,
  ingredientUnit: 72,
  // E3 · the round badge of «Маєш готовий список?».
  hintBadge: 40,
  // A place in the «Де» sheet (E4): its icon and name.
  placeTile: 76,
  // C3 · a path card of the entry and its drawing.
  discoverPathCard: 168,
  discoverPathArt: 118,
  // C3 · the clock badge on the «Під настрій і час» drawing, and its glyph.
  discoverPathBadge: 52,
  discoverPathBadgeGlyph: 30,
  // C3 «Чого хочеться» · a dish-type tile, its drawing, and the tick in its corner.
  dishTile: 84,
  dishTileArt: 36,
  dishTileCheck: 22,
  // C3 · the dot before a path's name over the title.
  pathDot: 10,
  // C4 · the white corner marks on the viewfinder: their side and line.
  viewfinderCorner: 28,
  viewfinderCornerStroke: 3,
  // C4 «Знайшли N продуктів» · a found product's row.
  reviewRow: 52,
} as const;

const shadows = {
  paper: `0 3px 0 ${colors.shadow.paper}`,
  paperSm: `0 2px 0 ${colors.shadow.paper}`,
  ink: `0 3px 0 ${colors.shadow.ink}`,
  accent: `0 3px 0 ${colors.fill.accent}`,
  recipeFirst: `0 3px 0 ${colors.shadow.recipeFirst}`,
  recipeSecond: `0 3px 0 ${colors.shadow.recipeSecond}`,
  recipeThird: `0 3px 0 ${colors.shadow.recipeThird}`,
  // A field being typed in: a soft blue ring outside its blue outline.
  focus: `0 0 0 3px ${alpha.accentRing}`,
  // The one soft shadow on paper: a menu card lifted over the page (E8 row menu).
  float: `0 10px 28px ${alpha.glassShadowFar}, 0 1px 3px ${alpha.glassShadowNear}`,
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
