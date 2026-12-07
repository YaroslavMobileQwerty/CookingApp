import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.surface.card,
    backgroundColor: theme.colors.fill.accent,
    variants: {
      isDot: {
        true: { width: theme.metrics.badgeDot, height: theme.metrics.badgeDot },
        false: {
          minWidth: theme.metrics.badge,
          height: theme.metrics.badge,
          paddingHorizontal: theme.space.s4,
        },
      },
    },
  },
}));

export default styles;
