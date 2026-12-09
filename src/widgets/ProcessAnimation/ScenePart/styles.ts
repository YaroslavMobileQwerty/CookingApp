import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create({
  // Every layer covers the whole icon, so the parts keep their places on the 56 grid.
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
});

export default styles;
