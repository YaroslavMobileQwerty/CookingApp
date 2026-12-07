import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  panel: {
    minHeight: theme.metrics.miniPanel,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    paddingLeft: theme.space.s6,
    paddingRight: theme.space.s14,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  // F4 · on another screen the panel fills with the ringing dish's ink.
  ringing: (ink: DishInk) => ({
    backgroundColor: theme.colors.recipe[ink],
    boxShadow: theme.shadows.ink,
  }),
  pressed: {
    opacity: theme.opacity.pressed,
  },
  open: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    alignSelf: 'stretch',
  },
  lines: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: theme.space.s2,
  },
  headline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  label: {
    flexShrink: 1,
  },
  more: {
    minWidth: theme.metrics.touchMin * 0.75,
    paddingHorizontal: theme.space.s8,
    paddingVertical: theme.space.s2,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    alignItems: 'center',
  },
  moreRinging: {
    borderColor: theme.colors.icon.onFill,
  },
  acknowledge: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default styles;
