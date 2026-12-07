import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s8,
  },
  title: {
    paddingHorizontal: theme.space.s20,
  },
  block: {
    paddingHorizontal: theme.space.s20,
  },
  // Edge to edge, with the 20 pt inside the strip (docs/03-screens.md, B1).
  strip: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
  },
  card: {
    width: theme.metrics.homeCard,
    gap: theme.space.s4,
  },
  friend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
    minHeight: theme.metrics.touchMin,
  },
  friendName: {
    flex: 1,
    minWidth: 0,
  },
  recipe: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  hint: {
    gap: theme.space.s12,
    alignItems: 'flex-start',
  },
}));

export default styles;
