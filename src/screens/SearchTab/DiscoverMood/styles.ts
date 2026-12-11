import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  group: {
    gap: theme.space.s8,
  },
  // «Кухня й інше»: the label with the chevron on its right, under the time.
  moreToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.space.s4,
    minHeight: theme.metrics.touchMin,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  more: {
    gap: theme.space.s16,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  bottom: {
    height: theme.space.s24,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
