import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s20,
  },
  block: {
    gap: theme.space.s8,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: theme.metrics.touchMin,
  },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  recentPress: {
    flex: 1,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  bannerText: {
    flex: 1,
    gap: theme.space.s4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
}));

export default styles;
