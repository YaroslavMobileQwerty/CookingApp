import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  composer: {
    gap: theme.space.s12,
  },
  // The postcard folded into a row while the note is written.
  mini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    padding: theme.space.s8,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  thumb: {
    width: theme.metrics.photoThumbSm,
    height: theme.metrics.photoThumbSm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
  },
  miniText: {
    flex: 1,
    minWidth: 0,
  },
  stars: {
    flexDirection: 'row',
    gap: theme.space.s2,
  },
  field: {
    gap: theme.space.s6,
  },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.space.s10,
  },
}));

export default styles;
