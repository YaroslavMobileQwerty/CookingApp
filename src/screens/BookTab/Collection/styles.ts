import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
  },
  spacer: {
    flex: 1,
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s8,
  },
  cover: {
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
  titleLines: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s2,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  sortCard: {
    flex: 1,
    minWidth: 0,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
}));

export default styles;
