import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s6,
    paddingTop: theme.space.s4,
    paddingBottom: theme.space.s6,
  },
  // A light-blue pill; `hitSlop` brings the target to 44 pt.
  chip: {
    justifyContent: 'center',
    paddingVertical: theme.space.s8,
    paddingHorizontal: theme.space.s12,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accentSoft,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
