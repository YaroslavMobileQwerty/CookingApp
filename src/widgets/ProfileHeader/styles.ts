import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    alignItems: 'center',
    gap: theme.space.s8,
    paddingVertical: theme.space.s16,
  },
  avatar: {
    minWidth: theme.metrics.touchMin,
    minHeight: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.space.s4,
    variants: {
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.space.s8,
    marginTop: theme.space.s8,
  },
}));

export default styles;
