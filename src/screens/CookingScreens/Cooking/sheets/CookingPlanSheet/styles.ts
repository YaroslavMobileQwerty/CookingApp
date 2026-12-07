import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  row: {
    minHeight: theme.metrics.listItem,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    paddingRight: theme.space.s4,
    backgroundColor: theme.colors.surface.card,
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
  },
  stripe: (ink: DishInk) => ({
    alignSelf: 'stretch',
    width: theme.space.s4,
    backgroundColor: theme.colors.recipe[ink],
  }),
  text: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    flexDirection: 'row',
  },
  action: {
    minWidth: theme.metrics.listItem * 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.s12,
    backgroundColor: theme.colors.surface.inverse,
  },
  actionAccent: {
    backgroundColor: theme.colors.fill.accent,
  },
}));

export default styles;
