import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A running scene: its layers lie over each other in a square the size of the icon.
  scene: (size: number) => ({
    width: size,
    height: size,
  }),
});

// The sway of a running process without a scene («інше»), in degrees each way.
export const SWAY_DEG = 6;
// The pulse of a ringing timer.
export const PULSE_SCALE = 1.08;

export default styles;
