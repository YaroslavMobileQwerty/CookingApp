import { StyleSheet } from 'react-native-unistyles';

// The row of `RecipeCard`, with a dashed frame where the cover is: this recipe does not exist yet.
const styles = StyleSheet.create(theme => ({
  row: {
    minHeight: theme.metrics.photoThumb + theme.space.s12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    paddingTop: theme.space.s6,
    paddingBottom: theme.space.s12,
    borderBottomWidth: theme.borderWidth.hairline,
    borderBottomColor: theme.colors.border.rule,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  thumb: {
    width: theme.metrics.photoThumb,
    height: theme.metrics.photoThumb,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.accent,
    backgroundColor: theme.colors.surface.card,
  },
  lines: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s2,
  },
}));

export default styles;
