import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  track: {
    justifyContent: 'center',
    width: theme.metrics.toggleWidth,
    height: theme.metrics.toggleHeight,
    paddingHorizontal: theme.space.s2,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    variants: {
      isOn: {
        true: { backgroundColor: theme.colors.fill.accent },
        false: { backgroundColor: theme.colors.fill.track },
      },
      isDisabled: {
        true: { opacity: theme.opacity.disabled },
        false: {},
      },
    },
  },
  knob: {
    width: theme.metrics.toggleKnob,
    height: theme.metrics.toggleKnob,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
}));

export default styles;
