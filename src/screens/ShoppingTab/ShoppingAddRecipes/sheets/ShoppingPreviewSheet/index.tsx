import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Checkbox } from '~/shared/ui/components/Checkbox';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ShoppingPreviewSheetProps } from './types';

export const SHOPPING_PREVIEW_SHEET = 'sheet_shopping_preview';

// G2 · «Переглянути (N)»: what each product becomes once added. A tap takes a product off or puts
// it back; merged products say what they join.
export const ShoppingPreviewSheet = ({
  isOpen,
  items,
  onToggle,
  onSubmit,
  onDismiss,
}: ShoppingPreviewSheetProps) => {
  const { t } = useTranslation();
  const count = items.filter(item => item.isSelected).length;

  return (
    <BottomSheet code={SHOPPING_PREVIEW_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="shopping-preview-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('shopping.add.previewTitle')}
        </StyledText>
        <ScrollView style={styles.list}>
          {items.map(item => (
            <View key={item.key} style={styles.item}>
              <Checkbox
                label={item.label}
                isChecked={item.isSelected}
                onToggle={isSelected => onToggle(item.key, isSelected)}
                testID={`shopping-preview-${item.key}`}
              />
              {item.detail && (
                <View style={styles.detail}>
                  <StyledText variant="meta" secondary>
                    {item.detail}
                  </StyledText>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
        <Button
          label={t('shopping.add.submit', { count })}
          onPress={onSubmit}
          isDisabled={count === 0}
          testID="shopping-preview-submit"
        />
      </View>
    </BottomSheet>
  );
};
