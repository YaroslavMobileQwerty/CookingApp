import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s8,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.s12,
    minHeight: theme.metrics.touchMin,
    paddingVertical: theme.space.s4,
    variants: {
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  previewText: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  // Edge to edge, with the 20 pt inside the strip (docs/03-screens.md, B1).
  strip: {
    marginHorizontal: -theme.space.s20,
  },
  stripContent: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
  },
}));

export default styles;
