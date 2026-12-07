import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  block: (width: number | undefined, height: number) => ({
    width: width ?? '100%',
    height,
    backgroundColor: theme.colors.fill.track,
    variants: {
      isRound: {
        true: { borderRadius: theme.radius.full },
        false: { borderRadius: theme.radius.sm },
      },
    },
  }),
}));

export default styles;
