import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { Badge } from '~/shared/ui/components/Badge';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { NotificationRowProps } from './types';

// One record of I4: who, what, on which recipe; a dot while unread.
export const NotificationRow = ({
  text,
  actorName,
  avatarPath,
  recipeTitle,
  isRead,
  unreadLabel,
  onPress,
  answer,
  hasDivider,
  testID,
}: NotificationRowProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ hasDivider, isPressed });
  const label = [isRead ? undefined : unreadLabel, text, recipeTitle ?? undefined]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={variantStyles.row} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={variantStyles.main}
        testID={testID && `${testID}-open`}
      >
        <PersonAvatar name={actorName} avatarPath={avatarPath} />
        <View style={variantStyles.text}>
          <StyledText variant="body" semibold={!isRead} numberOfLines={2}>
            {text}
          </StyledText>
          {recipeTitle && (
            <StyledText variant="meta" secondary numberOfLines={1}>
              {recipeTitle}
            </StyledText>
          )}
        </View>
        {!isRead && <Badge testID={testID && `${testID}-unread`} />}
      </Pressable>
      {answer && (
        <View style={variantStyles.trailing}>
          <IconButton
            icon="check"
            accessibilityLabel={answer.acceptLabel}
            onPress={() => answer.onAnswer(true)}
            isDisabled={answer.isDisabled}
            testID={testID && `${testID}-accept`}
          />
          <IconButton
            icon="close"
            accessibilityLabel={answer.declineLabel}
            onPress={() => answer.onAnswer(false)}
            isDisabled={answer.isDisabled}
            testID={testID && `${testID}-decline`}
          />
        </View>
      )}
    </View>
  );
};
