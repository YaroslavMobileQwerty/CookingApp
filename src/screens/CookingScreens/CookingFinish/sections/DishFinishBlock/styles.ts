import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  block: {
    gap: theme.space.s12,
  },
  // Under the postcard: the hint, the notes written here and «Дописати нотатку».
  under: {
    alignItems: 'center',
    gap: theme.space.s8,
  },
  note: {
    alignSelf: 'stretch',
  },
}));

export default styles;
