import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { LEADING_ICON_SIZE } from './styles';
import type { ListItemProps } from './types';

export const ListItem = ({
  title,
  subtitle,
  icon,
  isIconAccent = false,
  trailing,
  onPress,
  isDanger = false,
  hasDivider = false,
  testID,
}: ListItemProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();

  const variantStyles = styles.useVariants({ hasDivider, isPressed });

  const content = (
    <>
      {icon && (
        <View style={variantStyles.leading}>
          <Icon
            name={icon}
            size={LEADING_ICON_SIZE}
            intent={isDanger ? 'danger' : isIconAccent ? 'accent' : 'primary'}
          />
        </View>
      )}
      <View style={variantStyles.text}>
        <StyledText variant="body" danger={isDanger} isLifted={Boolean(icon) && !subtitle}>
          {title}
        </StyledText>
        {subtitle && (
          <StyledText variant="meta" secondary>
            {subtitle}
          </StyledText>
        )}
      </View>
      {trailing ?? (onPress && <Icon name="chev" intent="secondary" />)}
    </>
  );

  if (!onPress) {
    return (
      <View style={variantStyles.row} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.row}
      testID={testID}
    >
      {content}
    </Pressable>
  );
};
