import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create({
  // Every layer covers the whole icon, so the parts keep their places on the 56 grid. The point
  // it turns around is given in points.
  layer: (originX: number, originY: number) => ({
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    transformOrigin: [originX, originY, 0],
    pointerEvents: 'none',
  }),
});

export default styles;
