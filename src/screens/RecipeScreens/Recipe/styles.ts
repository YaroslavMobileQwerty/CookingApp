import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  spacer: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.space.s20,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  // D1 · «Шапка»: the cover; the main process stands in while the photo cannot be shown.
  cover: {
    width: '100%',
    aspectRatio: theme.metrics.photoAspect,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.fill.track,
  },
  translate: {
    alignItems: 'flex-start',
  },
  loading: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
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
