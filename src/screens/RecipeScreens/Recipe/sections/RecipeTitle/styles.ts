import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  block: {
    gap: theme.space.s2,
  },
  link: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
