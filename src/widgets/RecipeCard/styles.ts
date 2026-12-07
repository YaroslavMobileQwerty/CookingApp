import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    minHeight: theme.metrics.photoThumb + theme.space.s12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    paddingVertical: theme.space.s6,
  },
  divider: {
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  thumb: {
    width: theme.metrics.photoThumb,
    height: theme.metrics.photoThumb,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.fill.track,
  },
  author: {
    alignSelf: 'flex-start',
  },
  lines: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s2,
  },
}));

export default styles;
