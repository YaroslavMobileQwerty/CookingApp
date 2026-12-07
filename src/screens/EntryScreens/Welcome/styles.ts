import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  video: {
    ...StyleSheet.absoluteFillObject,
  },
  // Keeps the quote and the buttons readable over any frame of the video.
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.overlay.scrim,
  },
  content: {
    flex: 1,
    paddingTop: rt.insets.top + theme.space.s48,
    paddingBottom: Math.max(rt.insets.bottom, theme.space.s20),
    paddingHorizontal: theme.space.s20,
  },
  quote: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.space.s4,
  },
  actions: {
    gap: theme.space.s12,
  },
}));

export default styles;
