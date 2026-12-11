import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s16,
  },
  title: {
    paddingRight: theme.metrics.sheetTitleInset,
  },
  // The round field and, in B1, the filter button beside it.
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  field: {
    flex: 1,
  },
  badge: {
    position: 'absolute',
    top: theme.space.s2,
    right: theme.space.s2,
  },
  // Out to the sheet's edges past its side padding, so chips scroll off it, not clipped.
  chips: {
    flexGrow: 0,
    marginHorizontal: -theme.space.s20,
  },
  chipsContent: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
  },
  // «З моєї книги», «Усі рецепти», «На обід»: a handwritten heading over the rows.
  section: {
    gap: theme.space.s4,
    paddingTop: theme.space.s4,
  },
  heading: {
    gap: theme.space.s2,
  },
  // B1, an empty book: a light-blue note in place of the book's rows.
  hint: {
    flexDirection: 'row',
    gap: theme.space.s8,
    padding: theme.space.s12,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.accentTint,
  },
  hintText: {
    flex: 1,
  },
}));

export default styles;
