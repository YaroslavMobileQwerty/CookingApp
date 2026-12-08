import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { MenuSheetProps } from './types';

// A list of actions in a sheet: D1 «⋯», H1 «Довгий тап» on a card, H2 «⋯», H1 «Сортування».
// The parent closes the sheet on `onSelect`.
export const MenuSheet = <TKey extends string>({
  code,
  isOpen,
  title,
  items,
  onSelect,
  onDismiss,
  testID,
}: MenuSheetProps<TKey>) => (
  <BottomSheet code={code} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
    <View style={styles.content} testID={testID}>
      {title && (
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={2}>
            {title}
          </StyledText>
        </View>
      )}
      <View>
        {items.map((item, index) => (
          <ListItem
            key={item.key}
            title={item.label}
            subtitle={item.subtitle}
            icon={item.icon}
            isDanger={item.isDanger}
            hasDivider={index > 0}
            onPress={item.isDisabled ? undefined : () => onSelect(item.key)}
            trailing={item.isDisabled ? null : undefined}
            testID={testID ? `${testID}-${item.key}` : undefined}
          />
        ))}
      </View>
    </View>
  </BottomSheet>
);
