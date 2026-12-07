import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  banner: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    paddingHorizontal: theme.space.s16,
    paddingVertical: theme.space.s8,
    backgroundColor: theme.colors.surface.inverse,
    variants: {
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
}));

export default styles;
