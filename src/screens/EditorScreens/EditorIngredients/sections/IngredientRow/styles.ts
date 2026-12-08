import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.s6,
    paddingVertical: theme.space.s6,
  },
  fields: {
    flex: 1,
    gap: theme.space.s6,
  },
  quantity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
  },
  amount: {
    flex: 1,
  },
  unit: {
    minHeight: theme.metrics.field,
    minWidth: theme.metrics.field,
    flexDirection: 'row',
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
}));

export default styles;
