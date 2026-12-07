import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s6,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.space.s12,
  },
  // The title takes the room the stepper leaves. Sized to its own text, Android measured the
  // handwritten title narrower than it draws and cut the last letter («What you neea»).
  title: {
    flexGrow: 1,
    flexShrink: 1,
  },
  note: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
