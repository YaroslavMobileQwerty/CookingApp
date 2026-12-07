import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  page: (height: number) => ({
    height,
    paddingTop: theme.space.s16,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s20,
    gap: theme.space.s12,
  }),
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s8,
  },
  counter: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s12,
  },
  // Step-Photo: the photo on top, the text under it from the left.
  bodyContentPhoto: {
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },
  chipsPhoto: {
    justifyContent: 'flex-start',
  },
  icon: {
    width: theme.metrics.stepIcon,
    height: theme.metrics.stepIcon,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: theme.metrics.stepPhotoBadge,
    height: theme.metrics.stepPhotoBadge,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.space.s6,
  },
  actions: {
    gap: theme.space.s8,
  },
  state: {
    alignItems: 'center',
  },
  peek: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
}));

export default styles;
