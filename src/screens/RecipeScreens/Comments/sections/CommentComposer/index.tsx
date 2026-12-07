import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { COMMENT_KINDS } from '~/domain/community/comments';
import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';

import styles from './styles';
import type { CommentComposerProps } from './types';

// D3 · the field at the bottom: «коментар / питання», the paperclip, «Надіслати», and the reply
// line with «×». It only shows what the screen holds; the screen decides who may write.
export const CommentComposer = ({
  value,
  onChangeText,
  kind,
  onKindChange,
  photoUri,
  onAttach,
  onRemovePhoto,
  replyLabel,
  onCancelReply,
  onFocus,
  onSend,
  canSend,
  maxLength,
  labels,
  inputRef,
}: CommentComposerProps) => {
  const { theme } = useUnistyles();

  return (
    <View style={styles.composer} testID="comments-composer">
      {replyLabel ? (
        <View style={styles.line}>
          <View style={styles.grow}>
            <StyledText variant="meta" secondary numberOfLines={1} testID="comments-reply-label">
              {replyLabel}
            </StyledText>
          </View>
          <IconButton
            icon="close"
            size="sm"
            accessibilityLabel={labels.cancelReply}
            onPress={onCancelReply}
            testID="comments-reply-cancel"
          />
        </View>
      ) : (
        <View style={styles.line}>
          {COMMENT_KINDS.map(option => (
            <Chip
              key={option}
              label={labels.kinds[option]}
              isSelected={kind === option}
              onPress={() => onKindChange(option)}
              testID={`comments-kind-${option}`}
            />
          ))}
        </View>
      )}
      {photoUri && (
        <View style={styles.photo}>
          <CommunityPhoto
            uri={photoUri}
            size={theme.metrics.photoThumb}
            accessibilityLabel={labels.photo}
            testID="comments-attached-photo"
          />
          <IconButton
            icon="close"
            size="sm"
            accessibilityLabel={labels.removePhoto}
            onPress={onRemovePhoto}
            testID="comments-remove-photo"
          />
        </View>
      )}
      <View style={styles.field}>
        <IconButton
          icon="photo"
          accessibilityLabel={labels.attach}
          onPress={onAttach}
          testID="comments-attach"
        />
        <View style={styles.grow}>
          <TextInputField
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            onFocus={onFocus}
            placeholder={labels.placeholder}
            maxLength={maxLength}
            isMultiline
            isCompact
            testID="comments-input"
          />
        </View>
        <IconButton
          icon="send"
          accessibilityLabel={labels.send}
          onPress={onSend}
          isDisabled={!canSend}
          testID="comments-send"
        />
      </View>
    </View>
  );
};
