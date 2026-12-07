import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  page: (height: number) => ({
    height,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s20,
    justifyContent: 'center',
    gap: theme.space.s24,
  }),
  actions: {
    gap: theme.space.s8,
  },
}));

export default styles;
