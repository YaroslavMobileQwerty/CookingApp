import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => {
  const corner = theme.metrics.viewfinderCorner;
  const stroke = theme.metrics.viewfinderCornerStroke;
  const inset = theme.space.s16;
  return {
    root: {
      flex: 1,
      gap: theme.space.s14,
      paddingBottom: theme.space.s8,
    },
    denied: {
      gap: theme.space.s12,
      paddingTop: theme.space.s8,
    },
    frame: {
      flex: 1,
      overflow: 'hidden',
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surface.inverse,
    },
    viewfinder: {
      flex: 1,
    },
    // The four white corners that frame the shot.
    corner: {
      position: 'absolute',
      width: corner,
      height: corner,
      borderColor: theme.colors.text.onInverse,
    },
    topLeft: {
      left: inset,
      top: inset,
      borderLeftWidth: stroke,
      borderTopWidth: stroke,
      borderTopLeftRadius: theme.radius.sm,
    },
    topRight: {
      right: inset,
      top: inset,
      borderRightWidth: stroke,
      borderTopWidth: stroke,
      borderTopRightRadius: theme.radius.sm,
    },
    bottomLeft: {
      left: inset,
      bottom: inset,
      borderLeftWidth: stroke,
      borderBottomWidth: stroke,
      borderBottomLeftRadius: theme.radius.sm,
    },
    bottomRight: {
      right: inset,
      bottom: inset,
      borderRightWidth: stroke,
      borderBottomWidth: stroke,
      borderBottomRightRadius: theme.radius.sm,
    },
    actions: {
      gap: theme.space.s10,
    },
  };
});

export default styles;
