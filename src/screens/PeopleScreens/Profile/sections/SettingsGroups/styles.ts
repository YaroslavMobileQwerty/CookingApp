import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // A white band across the ruled page, edge to edge, closed by ink lines.
  page: {
    marginHorizontal: -theme.space.s20,
    paddingHorizontal: theme.space.s20,
    borderTopWidth: theme.borderWidth.regular,
    borderBottomWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  row: {
    minHeight: theme.metrics.settingsRow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    paddingVertical: theme.space.s8,
  },
  ruled: {
    borderTopWidth: theme.borderWidth.regular,
    borderTopColor: theme.colors.border.strong,
  },
  lines: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
