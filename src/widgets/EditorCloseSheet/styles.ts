import { StyleSheet } from 'react-native-unistyles';

// The sheet already ends at the home indicator's inset, so the content adds no bottom padding.
// A ghost button carries its own empty height: a small gap keeps «Скасувати» as close to
// «Видалити» as the title is to the first button.
const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
  },
  actions: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
  },
}));

export default styles;
