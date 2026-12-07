import { StyleSheet } from 'react-native-unistyles';

// The groups scroll inside the sheet past this share of the screen.
export const LIST_SCREEN_SHARE = 0.6;

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  list: {
    maxHeight: rt.screen.height * LIST_SCREEN_SHARE,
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
