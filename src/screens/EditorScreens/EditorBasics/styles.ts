import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  form: {
    gap: theme.space.s16,
    paddingTop: theme.space.s12,
  },
  // The cover tile stretches to the height of «Назва» and «Опис» beside it.
  head: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: theme.space.s12,
  },
  addPhoto: {
    width: theme.metrics.photoTile,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s6,
    padding: theme.space.s8,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.accent,
    backgroundColor: theme.colors.fill.accentTint,
  },
  cover: {
    width: theme.metrics.photoTile,
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  fields: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s8,
  },
  // «Порції», «Категорія» and «Бачать усі» on one paper card.
  settings: {
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
