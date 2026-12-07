import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.surface.inverse,
    paddingTop: rt.insets.top,
    paddingBottom: rt.insets.bottom,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s8,
  },
  pages: {
    flex: 1,
  },
  page: (width: number) => ({
    width,
    justifyContent: 'center',
  }),
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
}));

export default styles;
