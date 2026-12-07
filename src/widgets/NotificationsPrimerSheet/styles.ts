import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s16,
  },
  lockScreen: {
    height: theme.metrics.primerIllustration,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface.accent,
    paddingTop: theme.space.s32,
    paddingHorizontal: theme.space.s14,
    paddingBottom: theme.space.s14,
    alignItems: 'center',
    gap: theme.space.s4,
  },
  notification: {
    marginTop: 'auto',
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.s10,
    paddingVertical: theme.space.s12,
    paddingHorizontal: theme.space.s14,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.ink,
  },
  appIcon: {
    width: theme.metrics.primerAppIcon,
    height: theme.metrics.primerAppIcon,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationText: {
    flex: 1,
    minWidth: 0,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  notificationActions: {
    flexDirection: 'row',
    gap: theme.space.s8,
    marginTop: theme.space.s8,
  },
  notificationAction: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.space.s6,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  actions: {
    gap: theme.space.s8,
    paddingTop: theme.space.s12,
  },
}));

export default styles;
