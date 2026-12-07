import { StyleSheet } from 'react-native-unistyles';

export const CHECK_ICON_SIZE = 14;
export const CHECK_STROKE_WIDTH = 2.4;

const styles = StyleSheet.create(theme => ({
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    gap: theme.space.s6,
    minHeight: theme.metrics.touchMin,
    minWidth: theme.metrics.touchMin,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
    variants: {
      isSelected: {
        true: { boxShadow: 'none' },
        false: {},
      },
      tone: {
        accent: {},
        ink: {},
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
      isDisabled: {
        true: { opacity: theme.opacity.disabled },
        false: {},
      },
    },
    compoundVariants: [
      {
        isSelected: true,
        tone: 'accent',
        styles: {
          backgroundColor: theme.colors.fill.accent,
          borderColor: theme.colors.fill.accent,
        },
      },
      {
        isSelected: true,
        tone: 'ink',
        styles: {
          backgroundColor: theme.colors.surface.inverse,
          borderColor: theme.colors.surface.inverse,
        },
      },
    ],
  },
  dashed: {
    alignSelf: 'flex-start',
    paddingVertical: theme.space.s4,
    paddingHorizontal: theme.space.s10,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.muted,
    backgroundColor: theme.colors.surface.card,
  },
}));

export default styles;
