import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Button } from '~/shared/ui/components/Button';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Tag } from '~/shared/ui/components/Tag';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { CommentItemProps } from './types';

// One comment, question or reply (D3, and the D1 «Спільнота» preview): the author opens their
// profile, the photo opens full screen, the heart and «⋯» act at once. A record still being sent
// has no actions yet; a failed one offers «Повторити».
export const CommentItem = ({
  authorName,
  avatarPath,
  body,
  photo,
  likesCount,
  isLiked,
  isAnswer = false,
  isReply = false,
  status = 'sent',
  labels,
  onAuthor,
  onPhoto,
  onLike,
  onMore,
  onRetry,
  onReply,
  testID,
}: CommentItemProps) => {
  const { theme } = useUnistyles();
  const variantStyles = styles.useVariants({ isReply });
  const isSent = status === 'sent';

  return (
    <View style={variantStyles.row} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={authorName}
        onPress={onAuthor}
        style={styles.author}
        testID={testID && `${testID}-avatar`}
      >
        <PersonAvatar name={authorName} avatarPath={avatarPath} />
      </Pressable>
      <View style={styles.body}>
        <View style={styles.name}>
          <StyledText
            variant="bodySm"
            semibold
            accessibilityRole="button"
            onPress={onAuthor}
            numberOfLines={1}
            testID={testID && `${testID}-author`}
          >
            {authorName}
          </StyledText>
          {isAnswer && (
            <Tag label={labels.answer} tone="success" testID={testID && `${testID}-answer`} />
          )}
        </View>
        {body.length > 0 && <StyledText variant="body">{body}</StyledText>}
        {photo && (
          <CommunityPhoto
            path={photo.path}
            uri={photo.uri}
            size={theme.metrics.homeCardPhoto}
            onPress={onPhoto}
            accessibilityLabel={labels.photo}
            testID={testID && `${testID}-photo`}
          />
        )}
        {isSent ? (
          <View style={styles.actions}>
            <View style={styles.like}>
              <IconButton
                icon="heart"
                size="sm"
                isSelected={isLiked}
                accessibilityLabel={labels.like}
                onPress={onLike}
                testID={testID && `${testID}-like`}
              />
              {likesCount > 0 && (
                <StyledText variant="meta" secondary testID={testID && `${testID}-likes`}>
                  {likesCount}
                </StyledText>
              )}
            </View>
            {onReply && labels.reply && (
              <Button
                label={labels.reply}
                variant="ghost"
                size="md"
                onPress={onReply}
                testID={testID && `${testID}-reply`}
              />
            )}
            <IconButton
              icon="more"
              size="sm"
              accessibilityLabel={labels.more}
              onPress={onMore}
              testID={testID && `${testID}-more`}
            />
          </View>
        ) : (
          <View style={styles.status}>
            <StyledText
              variant="meta"
              secondary={status === 'sending'}
              danger={status === 'failed'}
              testID={testID && `${testID}-status`}
            >
              {status === 'sending' ? labels.sending : labels.failed}
            </StyledText>
            {status === 'failed' && (
              <Button
                label={labels.retry}
                variant="ghost"
                size="md"
                onPress={onRetry}
                testID={testID && `${testID}-retry`}
              />
            )}
          </View>
        )}
      </View>
    </View>
  );
};
