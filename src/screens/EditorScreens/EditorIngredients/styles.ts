import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // «+ Додати інгредієнт» as a blue link under the rows.
  actions: {
    alignItems: 'flex-start',
    paddingTop: theme.space.s4,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
