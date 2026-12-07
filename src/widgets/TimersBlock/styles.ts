import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  block: {
    gap: theme.metrics.timerGap,
  },
  row: {
    flexDirection: 'row',
    gap: theme.metrics.timerGap,
  },
  cell: {
    flex: 1,
    flexDirection: 'row',
  },
  placeholder: {
    minHeight: theme.metrics.timerChip,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.muted,
  },
}));

export default styles;
