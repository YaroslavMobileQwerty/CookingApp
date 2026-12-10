import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s8,
  },
  // D1 · «Шапка»: the frame of each page, 4:3 like the cover alone.
  frame: {
    width: '100%',
    aspectRatio: theme.metrics.photoAspect,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
  },
  page: {
    position: 'relative',
  },
  tag: {
    position: 'absolute',
    left: theme.space.s8,
    bottom: theme.space.s8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s8,
    paddingVertical: theme.space.s4,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface.card,
  },
  under: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
  caption: {
    flexShrink: 1,
  },
}));

export default styles;
