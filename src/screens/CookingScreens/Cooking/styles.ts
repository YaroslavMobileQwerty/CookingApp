import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  body: {
    flex: 1,
  },
  // F10 · a session of timers only: the block is the whole page, with the screen's margins and
  // a gap under the header.
  timersOnly: {
    flex: 1,
    paddingHorizontal: theme.space.s16,
    paddingTop: theme.space.s16,
  },
  // A gap under the header buttons and their shadow, so the block does not touch them.
  timers: {
    paddingHorizontal: theme.space.s16,
    paddingTop: theme.space.s12,
    paddingBottom: theme.space.s8,
  },
  // The block and the «+» that adds a timer for the step on screen.
  timersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  timersBlock: {
    flex: 1,
    minWidth: 0,
  },
  // The expanded block lies over the pages, so the step under it does not move.
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    paddingHorizontal: theme.space.s16,
    paddingTop: theme.space.s12,
    paddingBottom: theme.space.s12,
    backgroundColor: theme.colors.background.paper,
    boxShadow: theme.shadows.paperSm,
  },
  pager: {
    flex: 1,
  },
}));

export default styles;
