import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
    minHeight: theme.metrics.toast,
    paddingVertical: theme.space.s4,
    paddingLeft: theme.space.s16,
    paddingRight: theme.space.s8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface.inverse,
  },
  message: {
    flex: 1,
    minWidth: 0,
  },
  action: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    paddingHorizontal: theme.space.s4,
    variants: {
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
}));

export default styles;
