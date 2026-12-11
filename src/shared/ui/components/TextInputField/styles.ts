import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  container: {
    gap: theme.space.s6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    height: theme.metrics.field,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    variants: {
      hasError: {
        true: { borderColor: theme.colors.text.danger },
        false: {},
      },
      // While typing: a blue outline and a soft ring outside it.
      isFocused: {
        true: { borderColor: theme.colors.border.accent, boxShadow: theme.shadows.focus },
        false: {},
      },
      isMultiline: {
        true: {
          alignItems: 'flex-start',
          height: 'auto',
          minHeight: theme.metrics.fieldMultiline,
          paddingVertical: theme.space.s12,
        },
        false: {},
      },
      isCompact: {
        true: {},
        false: {},
      },
      isSmall: {
        true: { height: theme.metrics.buttonMd, paddingHorizontal: theme.space.s10 },
        false: {},
      },
      // A column: the small label over the text, the box grows with both.
      isLabelInside: {
        true: {
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'center',
          gap: 0,
          height: 'auto',
          minHeight: theme.metrics.field,
          paddingVertical: theme.space.s6,
        },
        false: {},
      },
      // A pill: the search fields (C1, C3 «що є вдома», B1 «Обрати рецепт»).
      isRound: {
        true: { borderRadius: theme.radius.full, paddingHorizontal: theme.space.s16 },
        false: {},
      },
      isInline: {
        true: {
          height: 'auto',
          minHeight: theme.metrics.touchMin,
          paddingHorizontal: 0,
          borderWidth: 0,
          borderRadius: 0,
          backgroundColor: 'transparent',
        },
        false: {},
      },
    },
    compoundVariants: [
      {
        isMultiline: true,
        isCompact: true,
        styles: { minHeight: theme.metrics.field },
      },
      {
        hasError: true,
        isFocused: true,
        styles: { borderColor: theme.colors.text.danger },
      },
    ],
  },
  inlineLabel: {
    flexShrink: 1,
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    ...theme.typography.body,
    color: theme.colors.text.primary,
    variants: {
      isMultiline: {
        true: { height: 'auto', minHeight: theme.metrics.fieldMultilineInput },
        false: {},
      },
      isCompact: {
        true: {},
        false: {},
      },
      isSmall: {
        true: {},
        false: {},
      },
      isLabelInside: {
        true: { flex: 0, height: 'auto' },
        false: {},
      },
      isInline: {
        true: {
          ...theme.typography.caption,
          fontFamily: theme.fonts.textSemiBold,
          height: 'auto',
          minHeight: theme.metrics.touchMin,
          textAlign: 'right',
        },
        false: {},
      },
    },
    compoundVariants: [
      {
        isMultiline: true,
        isCompact: true,
        styles: { minHeight: 0, maxHeight: theme.metrics.fieldMultilineInput },
      },
    ],
  },
}));

export default styles;
