import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  card: {
    gap: theme.space.s12,
    padding: theme.space.s14,
    marginTop: theme.space.s8,
    marginBottom: theme.space.s8,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.accent,
    backgroundColor: theme.colors.fill.accentTint,
    boxShadow: theme.shadows.paper,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.s12,
  },
  badge: {
    width: theme.metrics.hintBadge,
    height: theme.metrics.hintBadge,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s2,
  },
  // «борошно — 200 г» → борошно | 200 | г: what the parser does, shown once.
  example: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.space.s6,
  },
}));

export default styles;
