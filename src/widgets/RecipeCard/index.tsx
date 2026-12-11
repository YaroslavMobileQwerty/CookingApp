import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { RecipeCardProps } from './types';

const ICON_SHARE = 0.55;
const MENU_ACTION = 'menu';

// A recipe in the book, a collection and the search (H1, H2, C1): the cover (the main process
// without one), title, time, how many processes run at once, and for other people's recipes the
// author and the bookmark; in the book, where the recipe came from.
export const RecipeCard = ({
  title,
  meta,
  parallel,
  process,
  coverPhoto,
  coverBlurhash,
  hasDivider,
  onPress,
  onLongPress,
  menuLabel,
  author,
  bookmark,
  mark,
  testID,
}: RecipeCardProps) => {
  const { theme } = useUnistyles();
  const hasMenu = Boolean(onLongPress && menuLabel);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, meta, parallel, mark?.label].filter(Boolean).join(', ')}
      accessibilityActions={hasMenu ? [{ name: MENU_ACTION, label: menuLabel }] : undefined}
      onAccessibilityAction={event => {
        if (event.nativeEvent.actionName === MENU_ACTION) onLongPress?.();
      }}
      accessibilityState={onPress ? undefined : { disabled: true }}
      disabled={!onPress && !onLongPress}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, hasDivider && styles.divider, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.thumb}>
        <RecipePhoto
          path={coverPhoto}
          isThumb
          blurhash={coverBlurhash}
          accessibilityLabel={title}
          fallback={<ProcessIcon process={process} size={theme.metrics.photoThumb * ICON_SHARE} />}
          testID={testID && `${testID}-cover`}
        />
      </View>
      <View style={styles.lines}>
        <StyledText variant="body" semibold numberOfLines={2}>
          {title}
        </StyledText>
        <View style={styles.metaRow}>
          <StyledText variant="meta" secondary numberOfLines={1}>
            {meta}
          </StyledText>
          {mark && (
            <StyledText
              variant="noteXs"
              accent={mark.isAccent}
              secondary={!mark.isAccent}
              numberOfLines={1}
              testID={testID && `${testID}-mark`}
            >
              {mark.label}
            </StyledText>
          )}
        </View>
        {parallel && (
          <StyledText variant="tag" accent numberOfLines={1}>
            {parallel}
          </StyledText>
        )}
        {author && (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={author.label}
            hitSlop={theme.hitSlop.lg}
            onPress={author.onPress}
            style={({ pressed }) => [styles.author, pressed && styles.pressed]}
            testID={author.testID}
          >
            <StyledText variant="meta" secondary numberOfLines={1}>
              {author.label}
            </StyledText>
          </Pressable>
        )}
      </View>
      {bookmark && (
        <IconButton
          icon="bookmark"
          selectedIcon="bookmarkFilled"
          accessibilityLabel={bookmark.accessibilityLabel}
          isSelected={bookmark.isSaved}
          onPress={bookmark.onPress}
          testID={bookmark.testID}
        />
      )}
    </Pressable>
  );
};
