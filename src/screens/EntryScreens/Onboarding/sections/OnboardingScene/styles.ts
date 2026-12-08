import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // A picture of the app, not controls: it takes no touches.
  scene: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.space.s16,
    pointerEvents: 'none',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s14,
  },
  stepText: {
    flex: 1,
    gap: theme.space.s4,
  },
  page: {
    gap: theme.space.s8,
  },
  struck: {
    paddingVertical: theme.space.s4,
  },
  note: {
    alignSelf: 'flex-end',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  shopping: {
    alignSelf: 'flex-start',
  },
}));

export default styles;
