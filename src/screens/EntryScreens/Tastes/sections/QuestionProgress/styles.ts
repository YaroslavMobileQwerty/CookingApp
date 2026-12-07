import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    gap: theme.space.s6,
  },
  segment: (isFilled: boolean) => ({
    flex: 1,
    height: theme.space.s6,
    borderRadius: theme.radius.full,
    backgroundColor: isFilled ? theme.colors.fill.accent : theme.colors.fill.track,
  }),
}));

export default styles;
