import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  entry: {
    paddingVertical: theme.space.s8,
    borderBottomWidth: theme.borderWidth.regular,
    borderBottomColor: theme.colors.border.rule,
    backgroundColor: theme.colors.background.paper,
  },
  entryHead: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    gap: theme.space.s2,
  },
  titleLink: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  details: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s4,
  },
  photo: {
    height: theme.metrics.stepPhoto,
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  notes: {
    gap: theme.space.s4,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
}));

export default styles;
