import { StyleSheet } from 'react-native-unistyles';

import type { TextVariant } from '~/shared/ui/components/StyledText/types';
import type { AppTheme } from '~/shared/ui/styles/theme';

import type { AvatarSize } from './types';

// The handwritten letter is about 0.55 of the circle.
export const LETTER_VARIANT: Record<AvatarSize, TextVariant> = {
  sm: 'noteXs',
  md: 'noteLg',
  lg: 'titleLg',
};

// A Caveat capital sits high in its line box: it is lowered by about 0.1 of its size to look
// centred in the circle.
const LETTER_DROP_RATIO = 0.1;

const letterDrop = (theme: AppTheme, size: AvatarSize) => ({
  transform: [{ translateY: theme.typography[LETTER_VARIANT[size]].fontSize * LETTER_DROP_RATIO }],
});

const styles = StyleSheet.create(theme => ({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    overflow: 'hidden',
    variants: {
      size: {
        sm: { width: theme.metrics.avatarSm, height: theme.metrics.avatarSm },
        md: { width: theme.metrics.avatar, height: theme.metrics.avatar },
        lg: { width: theme.metrics.avatarLg, height: theme.metrics.avatarLg },
      },
    },
  },
  image: {
    width: '100%',
    height: '100%',
  },
  // Spans the circle, so the slanted stroke of a handwritten letter is not clipped by a text box
  // as narrow as its advance.
  letter: {
    alignSelf: 'stretch',
    variants: {
      size: {
        sm: letterDrop(theme, 'sm'),
        md: letterDrop(theme, 'md'),
        lg: letterDrop(theme, 'lg'),
      },
    },
  },
}));

export default styles;
