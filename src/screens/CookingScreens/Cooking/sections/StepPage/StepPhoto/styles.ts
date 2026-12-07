import { StyleSheet } from 'react-native-unistyles';

// How far the scrim reaches past the page, so it covers the whole scroll area at any offset.
const SCRIM_OVERHANG = -2000;

const styles = StyleSheet.create(theme => ({
  // Stands where the big icon stands. Zoomed, it rises over a scrim (Step-Photo-Zoom); the
  // timers block above the pager is never covered.
  frame: {
    alignSelf: 'stretch',
    height: theme.metrics.stepPhoto,
    zIndex: 2,
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.fill.track,
  },
  badge: {
    position: 'absolute',
    right: theme.space.s10,
    bottom: theme.space.s10,
  },
  scrim: {
    position: 'absolute',
    top: SCRIM_OVERHANG,
    right: SCRIM_OVERHANG,
    bottom: SCRIM_OVERHANG,
    left: SCRIM_OVERHANG,
    zIndex: 1,
    backgroundColor: theme.colors.overlay.scrim,
  },
}));

export default styles;
