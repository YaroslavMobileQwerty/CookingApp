import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Texts stretch and centre themselves: a handwritten line measured to its own width clips the
  // overhang of its last letter.
  header: {
    gap: theme.space.s6,
    paddingTop: theme.space.s12,
  },
  badge: {
    alignSelf: 'center',
    width: theme.metrics.finishBadge,
    height: theme.metrics.finishBadge,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.success,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default styles;
