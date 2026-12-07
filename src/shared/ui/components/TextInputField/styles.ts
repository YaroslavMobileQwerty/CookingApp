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
    },
    compoundVariants: [
      {
        isMultiline: true,
        isCompact: true,
        styles: { minHeight: theme.metrics.field },
      },
    ],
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
