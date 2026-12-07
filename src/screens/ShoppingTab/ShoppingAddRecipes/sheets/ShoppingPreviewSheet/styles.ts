import { StyleSheet } from 'react-native-unistyles';

// The list scrolls inside the sheet past this share of the screen.
export const LIST_SCREEN_SHARE = 0.55;

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  list: {
    maxHeight: rt.screen.height * LIST_SCREEN_SHARE,
  },
  item: {
    paddingVertical: theme.space.s2,
  },
  detail: {
    paddingLeft: theme.metrics.control + theme.space.s10,
  },
}));

export default styles;
