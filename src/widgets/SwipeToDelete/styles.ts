import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // The row covers the delete action until it is swiped; a see-through row would show it.
  content: {
    backgroundColor: theme.colors.background.paper,
  },
  action: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    flex: 1,
    paddingHorizontal: theme.space.s20,
    backgroundColor: theme.colors.surface.inverse,
    borderRadius: theme.radius.sm,
  },
}));

export default styles;
