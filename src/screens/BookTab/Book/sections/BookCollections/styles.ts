import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
  },
  tile: {
    width: theme.metrics.homeCard,
    minHeight: theme.metrics.listItem,
    justifyContent: 'center',
    gap: theme.space.s2,
    paddingHorizontal: theme.space.s12,
    paddingVertical: theme.space.s8,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.fill.track,
  },
  create: {
    borderStyle: 'dashed',
    backgroundColor: theme.colors.surface.card,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
