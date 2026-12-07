import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.space.s20,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s24,
  },
  benefits: {
    gap: theme.space.s12,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  benefitText: {
    flex: 1,
  },
  plans: {
    gap: theme.space.s12,
  },
  footer: {
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
