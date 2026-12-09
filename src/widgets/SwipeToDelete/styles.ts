import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // The paper behind the row, unless the row stands on the page as it is (H3 entries on the
  // notebook lines).
  content: {
    variants: {
      isTransparent: {
        true: {},
        false: { backgroundColor: theme.colors.background.paper },
      },
    },
  },
  actionArea: {
    flex: 1,
  },
  action: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'flex-end',
    overflow: 'hidden',
    paddingHorizontal: theme.space.s20,
    backgroundColor: theme.colors.surface.inverse,
    borderRadius: theme.radius.sm,
  },
}));

export default styles;
