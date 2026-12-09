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
    backgroundColor: theme.colors.fill.track,
  },
  author: {
    alignSelf: 'flex-start',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: theme.space.s8,
  },
  lines: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s2,
  },
}));

export default styles;
