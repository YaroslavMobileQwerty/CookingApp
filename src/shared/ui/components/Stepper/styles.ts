import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    variants: {
      isCompact: {
        true: { gap: theme.space.s6 },
        false: {},
      },
    },
  },
  value: {
    minWidth: theme.metrics.stepperValueMin,
    alignItems: 'center',
    variants: {
      isCompact: {
        true: { minWidth: theme.space.s32 },
        false: {},
      },
    },
  },
}));

export default styles;
