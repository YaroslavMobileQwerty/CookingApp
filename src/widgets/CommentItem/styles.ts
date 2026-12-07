import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.s12,
    paddingVertical: theme.space.s8,
    variants: {
      isReply: {
        true: { paddingLeft: theme.metrics.avatar + theme.space.s12 },
        false: {},
      },
    },
  },
  author: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s4,
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  like: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
}));

export default styles;
