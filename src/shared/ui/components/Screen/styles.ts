import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background.paper,
    variants: {
      hasTopInset: {
        true: { paddingTop: rt.insets.top },
        false: {},
      },
      hasBottomInset: {
        true: { paddingBottom: rt.insets.bottom },
        false: {},
      },
    },
  },
}));

export default styles;
