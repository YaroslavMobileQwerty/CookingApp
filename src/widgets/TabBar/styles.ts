import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  // Floats over the content, which scrolls under it. On a phone with a home indicator the bar
  // sits just above it, as in the mock-up.
  bar: {
    position: 'absolute',
    left: theme.space.s12,
    right: theme.space.s12,
    bottom: Math.max(rt.insets.bottom - theme.space.s8, theme.space.s12),
    height: theme.metrics.tabBar,
    borderRadius: theme.radius.full,
    variants: {
      isGlass: {
        true: { boxShadow: theme.glass.shadow },
        false: {
          backgroundColor: theme.colors.surface.card,
          borderWidth: theme.borderWidth.hairline,
          borderColor: theme.colors.border.rule,
        },
      },
    },
  },
  glass: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
  },
  glassFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.hairline,
    borderColor: theme.glass.edge,
    backgroundImage: `linear-gradient(180deg, ${theme.glass.fillTop}, ${theme.glass.fillBottom})`,
    boxShadow: `inset 0 1px 1px ${theme.glass.highlight}, inset 0 -1px 1px ${theme.glass.innerShade}`,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s2,
    paddingHorizontal: theme.space.s4,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    height: theme.metrics.tabBarItem,
    justifyContent: 'center',
  },
  tabContent: {
    alignItems: 'center',
    gap: theme.space.s2,
  },
  // The glass «lens» under the active tab. One lens for the whole bar: it stretches over to the
  // tab that becomes active. Without insets of its own it is centred vertically by the row.
  lens: {
    position: 'absolute',
    left: 0,
    height: theme.metrics.tabBarItem,
    borderRadius: theme.radius.full,
    backgroundImage: `linear-gradient(180deg, ${theme.glass.lensTintTop}, ${theme.glass.lensTintBottom})`,
    boxShadow: `inset 0 1px 0 ${theme.glass.lensHighlight}, inset 0 0 0 1px ${theme.glass.lensEdge}`,
  },
  icon: {
    flexDirection: 'row',
  },
  badge: {
    position: 'absolute',
    variants: {
      hasCount: {
        true: { top: -theme.space.s4, right: -theme.space.s10 },
        false: { top: -theme.space.s2, right: -theme.space.s4 },
      },
    },
  },
}));

export default styles;
