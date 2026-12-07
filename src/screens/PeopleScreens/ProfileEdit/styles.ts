import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  title: {
    flex: 1,
    alignItems: 'center',
  },
  // Balances the back button, so the title sits in the middle of the screen.
  headerSpacer: {
    width: theme.metrics.buttonMd,
  },
  content: {
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s24,
  },
  avatar: {
    alignSelf: 'center',
    minWidth: theme.metrics.touchMin,
    minHeight: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.space.s8,
    variants: {
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
  },
}));

export default styles;
