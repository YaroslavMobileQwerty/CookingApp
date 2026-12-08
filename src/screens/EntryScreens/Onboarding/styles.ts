import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.space.s8,
  },
  slide: {
    width: rt.screen.width,
    justifyContent: 'flex-end',
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s24,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  next: {
    flexShrink: 1,
    minWidth: theme.metrics.onboardingButton,
  },
}));

export default styles;
