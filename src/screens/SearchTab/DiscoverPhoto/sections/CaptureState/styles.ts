import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    flex: 1,
    gap: theme.space.s24,
    paddingHorizontal: theme.space.s24,

    variants: {
      // Without the camera the explanation and its buttons sit in the middle; with it the
      // viewfinder takes the space between the text and the buttons.
      isDenied: {
        true: { justifyContent: 'center' },
        false: { gap: theme.space.s16, paddingBottom: theme.space.s8 },
      },
    },
  },
  text: {
    alignItems: 'center',
    gap: theme.space.s8,
  },
  frame: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: theme.borderWidth.regular,
    borderRadius: theme.radius.sm,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.inverse,
  },
  viewfinder: {
    flex: 1,
  },
  actions: {
    gap: theme.space.s12,
  },
}));

export default styles;
