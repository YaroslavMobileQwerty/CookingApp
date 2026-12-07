import { Fragment } from 'react';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { orderReplies } from '~/domain/community/comments';
import { useReplies } from '~/shared/api/queries/comments';
import { Button } from '~/shared/ui/components/Button';
import { Skeleton } from '~/shared/ui/components/Skeleton';

import styles from './styles';
import type { CommentThreadProps } from './types';

// D3 · one record with its branch: «Показати відповіді (N)» loads the replies once, the marked
// answer first and the rest oldest first.
export const CommentThread = ({
  thread,
  pending,
  isExpanded,
  onExpand,
  expandLabel,
  renderRecord,
  renderPending,
}: CommentThreadProps) => {
  const { theme } = useUnistyles();
  const replies = useReplies(thread.id, isExpanded);
  const ordered = orderReplies(replies.data ?? []);

  return (
    <View style={styles.thread} testID={`thread-${thread.id}`}>
      {renderRecord({
        record: thread,
        kind: thread.kind,
        threadId: thread.id,
        isReply: false,
        isAnswer: false,
      })}
      {!isExpanded && thread.repliesCount > 0 && (
        <View style={styles.expand}>
          <Button
            label={expandLabel}
            variant="ghost"
            size="md"
            onPress={onExpand}
            testID={`thread-${thread.id}-expand`}
          />
        </View>
      )}
      {isExpanded && replies.isLoading && (
        <View style={styles.loading}>
          <Skeleton height={theme.metrics.listItem} />
        </View>
      )}
      {isExpanded &&
        ordered.map(reply => (
          <Fragment key={reply.id}>
            {renderRecord({
              record: reply,
              kind: thread.kind,
              threadId: thread.id,
              isReply: true,
              isAnswer: reply.isAnswer,
            })}
          </Fragment>
        ))}
      {pending.map(item => (
        <Fragment key={item.localId}>{renderPending(item)}</Fragment>
      ))}
    </View>
  );
};
