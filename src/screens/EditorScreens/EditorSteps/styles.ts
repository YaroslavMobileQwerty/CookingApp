import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  top: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s4,
  },
  add: {
    gap: theme.space.s6,
  },
  // «+ Додати крок» and «Розкласти паралельно» as blue links, side by side when they fit.
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: theme.space.s16,
    paddingTop: theme.space.s8,
  },
  timeline: {
    paddingVertical: theme.space.s12,
  },
  parallel: {
    alignItems: 'flex-start',
    gap: theme.space.s4,
    paddingTop: theme.space.s8,
  },
  footer: {
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
