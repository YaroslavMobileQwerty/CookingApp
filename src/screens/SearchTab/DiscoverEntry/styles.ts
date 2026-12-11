import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s14,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s24,
  },
  cards: {
    gap: theme.space.s14,
  },
  moodArt: {
    width: theme.metrics.discoverPathArt,
    height: theme.metrics.discoverPathArt,
  },
  moodPot: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  moodClock: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: theme.metrics.discoverPathBadge,
    height: theme.metrics.discoverPathBadge,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default styles;
