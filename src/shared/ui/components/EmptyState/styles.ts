import { StyleSheet } from 'react-native-unistyles';

export const ILLUSTRATION_ICON_SIZE = 58;
export const ILLUSTRATION_STROKE_WIDTH = 1.5;
// From the J2 mock-up: a readable measure for the explanation, and a button column that does not
// stretch across the screen.
const MESSAGE_MAX_WIDTH = 300;
const ACTIONS_MIN_WIDTH = 240;

const styles = StyleSheet.create(theme => ({
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
  },
  illustration: {
    width: theme.metrics.stateIllustration,
    height: theme.metrics.stateIllustration,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  message: {
    maxWidth: MESSAGE_MAX_WIDTH,
  },
  actions: {
    minWidth: ACTIONS_MIN_WIDTH,
    gap: theme.space.s8,
  },
}));

export default styles;
