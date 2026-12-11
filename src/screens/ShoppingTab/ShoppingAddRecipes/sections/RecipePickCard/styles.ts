import { StyleSheet } from 'react-native-unistyles';

export const CHECK_ICON_SIZE = 16;
export const CHECK_STROKE_WIDTH = 2.8;
export const TITLE_CHEVRON_SIZE = 16;

const styles = StyleSheet.create(theme => ({
  // G2 · Б1 (the board of 10.12.2026): one card to a row, the photo across the top. A chosen card
  // has a blue outline and a blue paper shadow.
  card: {
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    backgroundColor: theme.colors.surface.card,
    variants: {
      isChosen: {
        true: { borderColor: theme.colors.border.accent, boxShadow: theme.shadows.accent },
        false: { borderColor: theme.colors.border.strong, boxShadow: theme.shadows.paper },
      },
    },
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  photo: {
    height: theme.metrics.recipePickPhoto,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.fill.track,
  },
  // The 44 pt corner of the photo; the circle sits in it.
  check: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: theme.metrics.touchMin + theme.space.s8,
    height: theme.metrics.touchMin + theme.space.s8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: theme.metrics.iconButtonSm,
    height: theme.metrics.iconButtonSm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    variants: {
      isChosen: {
        true: { backgroundColor: theme.colors.fill.accent },
        false: {
          borderWidth: theme.borderWidth.regular,
          borderColor: theme.colors.border.strong,
          backgroundColor: theme.colors.surface.card,
        },
      },
    },
  },
  body: {
    gap: theme.space.s2,
    paddingHorizontal: theme.space.s12,
    paddingTop: theme.space.s10,
    paddingBottom: theme.space.s12,
  },
  // The title opens the recipe: its own target, at least 44 pt high.
  title: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: theme.metrics.touchMin - theme.space.s10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
  },
  titleText: {
    flexShrink: 1,
  },
  servings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s12,
    paddingVertical: theme.space.s8,
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
  },
}));

export default styles;
