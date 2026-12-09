import { StyleSheet } from 'react-native-unistyles';

export const UNIT_CHEVRON_SIZE = 14;

const styles = StyleSheet.create(theme => ({
  root: {
    paddingVertical: theme.space.s2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  amount: {
    width: theme.metrics.ingredientAmount,
  },
  unit: {
    width: theme.metrics.ingredientUnit,
    height: theme.metrics.buttonMd,
    flexDirection: 'row',
    gap: theme.space.s2,
    paddingHorizontal: theme.space.s8,
    alignItems: 'center',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  unitText: {
    flex: 1,
    minWidth: 0,
  },
  // Product hints under the name, past the drag handle.
  suggestions: {
    paddingLeft: theme.metrics.touchMin + theme.space.s6,
  },
}));

export default styles;
