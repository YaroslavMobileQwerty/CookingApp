import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create({
  ring: (size: number) => ({
    width: size,
    height: size,
    alignItems: 'center',
    justifyContent: 'center',
  }),
  svg: {
    ...StyleSheet.absoluteFillObject,
  },
});

export default styles;
