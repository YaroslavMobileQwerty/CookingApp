import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { ILLUSTRATION_ICON_SIZE, ILLUSTRATION_STROKE_WIDTH } from './styles';
import type { EmptyStateProps } from './types';

// An explanation in place of content, and a way forward when there is one.
export const EmptyState = ({
  icon,
  title,
  message,
  action,
  secondaryAction,
  testID,
}: EmptyStateProps) => (
  <View style={styles.state} testID={testID}>
    <View style={styles.illustration}>
      <Icon name={icon} size={ILLUSTRATION_ICON_SIZE} strokeWidth={ILLUSTRATION_STROKE_WIDTH} />
    </View>
    <StyledText variant="heading" accessibilityRole="header" isCentered>
      {title}
    </StyledText>
    {message && (
      <View style={styles.message}>
        <StyledText variant="body" secondary isCentered>
          {message}
        </StyledText>
      </View>
    )}
    {(action || secondaryAction) && (
      <View style={styles.actions}>
        {action && (
          <Button label={action.label} onPress={action.onPress} isLoading={action.isLoading} />
        )}
        {secondaryAction && (
          <Button
            label={secondaryAction.label}
            onPress={secondaryAction.onPress}
            isLoading={secondaryAction.isLoading}
            variant="ghost"
            size="md"
          />
        )}
      </View>
    )}
  </View>
);
