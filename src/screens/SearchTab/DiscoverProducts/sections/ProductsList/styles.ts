import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s12,
  },
  top: {
    gap: theme.space.s12,
  },
  tabs: {
    gap: theme.space.s8,
  },
  content: {
    gap: theme.space.s20,
    paddingBottom: theme.space.s24,
  },
  pantry: {
    paddingVertical: theme.space.s6,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.fill.accentTint,
  },
  pantryBody: {
    gap: theme.space.s10,
  },
  pantryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  pantryText: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s4,
  },
  section: {
    gap: theme.space.s8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
}));

export default styles;
