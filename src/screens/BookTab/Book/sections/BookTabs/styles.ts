import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Edge to edge: the tabs scroll out under the screen's side margins.
  row: {
    marginHorizontal: -theme.space.s20,
  },
  content: {
    alignItems: 'center',
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
  },
  tab: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  underline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: theme.space.s4,
  },
  // «+ Колекція»: a dashed pill, an action rather than a tab.
  create: {
    minHeight: theme.metrics.iconButtonSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s12,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.muted,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface.card,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
