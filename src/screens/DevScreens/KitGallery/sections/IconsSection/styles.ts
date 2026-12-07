import { StyleSheet } from 'react-native-unistyles';

export const GALLERY_ICON_SIZE = 24;
const CELL_WIDTH = 72;

const styles = StyleSheet.create(theme => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: theme.space.s16,
  },
  cell: {
    width: CELL_WIDTH,
    alignItems: 'center',
    gap: theme.space.s4,
  },
}));

export default styles;
