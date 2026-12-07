import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
  },
  value: {
    minWidth: theme.metrics.stepperValueMin,
    alignItems: 'center',
  },
}));

export default styles;
