import { Pressable, View } from 'react-native';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { PhotoFooterProps } from './types';

// D4 · under the photo in full screen: the author (opens I2), the caption, the heart and «⋯».
export const PhotoFooter = ({
  authorName,
  avatarPath,
  caption,
  likesCount,
  isLiked,
  labels,
  onAuthor,
  onLike,
  onMore,
}: PhotoFooterProps) => (
  <View style={styles.footer} testID="photo-footer">
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={authorName}
        onPress={onAuthor}
        style={styles.author}
        testID="photo-author"
      >
        <PersonAvatar name={authorName} avatarPath={avatarPath} size="sm" />
        <StyledText variant="bodySm" semibold onInverse numberOfLines={1}>
          {authorName}
        </StyledText>
      </Pressable>
      <View style={styles.like}>
        <IconButton
          icon="heart"
          size="sm"
          isSelected={isLiked}
          accessibilityLabel={labels.like}
          onPress={onLike}
          testID="photo-like"
        />
        {likesCount > 0 && (
          <StyledText variant="meta" onInverse testID="photo-likes">
            {likesCount}
          </StyledText>
        )}
      </View>
      <IconButton
        icon="more"
        size="sm"
        accessibilityLabel={labels.more}
        onPress={onMore}
        testID="photo-more"
      />
    </View>
    {caption.length > 0 && (
      <StyledText variant="body" onInverse testID="photo-caption">
        {caption}
      </StyledText>
    )}
  </View>
);
