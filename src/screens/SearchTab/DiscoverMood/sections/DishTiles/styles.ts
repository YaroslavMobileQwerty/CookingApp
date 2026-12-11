import { StyleSheet } from 'react-native-unistyles';

// «Тип страви»: four tiles in a row.
export const DISH_COLUMNS = 4;

const styles = StyleSheet.create((theme, rt) => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  tile: (isSelected: boolean) => ({
    width:
      (rt.screen.width - theme.space.s20 * 2 - theme.space.s8 * (DISH_COLUMNS - 1)) / DISH_COLUMNS,
    minHeight: theme.metrics.dishTile,
    alignItems: 'center',
    gap: theme.space.s4,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s6,
    paddingHorizontal: theme.space.s4,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.regular,
    borderColor: isSelected ? theme.colors.border.accent : theme.colors.border.strong,
    backgroundColor: isSelected ? theme.colors.fill.accentTint : theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
  }),
  pressed: {
    opacity: theme.opacity.pressed,
  },
  check: {
    position: 'absolute',
    right: theme.space.s6,
    top: theme.space.s6,
    width: theme.metrics.dishTileCheck,
    height: theme.metrics.dishTileCheck,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export default styles;
