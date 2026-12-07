import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  composer: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
    backgroundColor: theme.colors.background.paper,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  grow: {
    flex: 1,
    minWidth: 0,
  },
  photo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.s4,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.space.s8,
  },
}));

export default styles;
