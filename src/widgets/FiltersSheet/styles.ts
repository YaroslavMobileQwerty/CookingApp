import { StyleSheet } from 'react-native-unistyles';

// The groups scroll inside the sheet past this share of the screen.
export const LIST_SCREEN_SHARE = 0.6;
// With the keyboard up the list gives up the keyboard's height, down to this share, so the sheet
// still fits above it and «Без чого ще» stays in sight.
const LIST_MIN_SCREEN_SHARE = 0.2;

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s16,
  },
  list: {
    maxHeight: Math.max(
      rt.screen.height * LIST_MIN_SCREEN_SHARE,
      rt.screen.height * LIST_SCREEN_SHARE - rt.insets.ime,
    ),
  },
  listContent: {
    gap: theme.space.s16,
    paddingBottom: theme.space.s8,
  },
  group: {
    gap: theme.space.s8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  apply: {
    flex: 1,
  },
}));

export default styles;
