import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  box: (size: number) => ({
    width: size,
    height: size,
  }),
  frame: {
    flex: 1,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.fill.track,
    variants: {
      isContained: {
        true: { borderRadius: 0, backgroundColor: theme.colors.surface.inverse },
        false: {},
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  image: {
    width: '100%',
    height: '100%',
  },
}));

export default styles;
