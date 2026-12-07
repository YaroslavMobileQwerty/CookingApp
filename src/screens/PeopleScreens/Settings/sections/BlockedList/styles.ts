import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  state: {
    paddingVertical: theme.space.s32,
  },
  loading: {
    gap: theme.space.s8,
  },
}));

export default styles;
