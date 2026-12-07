import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    gap: theme.space.s14,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  intro: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s6,
  },
  burners: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
  units: {
    gap: theme.space.s12,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
