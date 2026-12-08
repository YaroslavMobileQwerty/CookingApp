import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { NOTE_MAX_LENGTH } from '~/domain/shopping/types';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { ShoppingItemSheetProps } from './types';

export const SHOPPING_ITEM_SHEET = 'sheet_shopping_item';

// G3 · Позиція списку: amount, unit, department and a note. The screen keeps the draft, so the
// unit and department sheets can open over it and come back.
export const ShoppingItemSheet = ({
  isOpen,
  name,
  amountText,
  amountError,
  unitLabel,
  departmentLabel,
  note,
  onAmountText,
  onNote,
  onUnit,
  onDepartment,
  onSave,
  onDelete,
  onDismiss,
}: ShoppingItemSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={SHOPPING_ITEM_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="shopping-item-sheet">
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={2}>
            {name}
          </StyledText>
        </View>
        <TextInputField
          label={t('shopping.item.amount')}
          placeholder={t('shopping.item.amountPlaceholder')}
          value={amountText}
          onChangeText={onAmountText}
          keyboardType="numbers-and-punctuation"
          error={amountError}
          testID="shopping-item-amount"
        />
        <View>
          <ListItem
            title={t('shopping.item.unit')}
            trailing={<StyledText variant="body">{unitLabel}</StyledText>}
            onPress={onUnit}
            testID="shopping-item-unit"
          />
          <ListItem
            title={t('shopping.item.department')}
            trailing={<StyledText variant="body">{departmentLabel}</StyledText>}
            onPress={onDepartment}
            hasDivider
            testID="shopping-item-department"
          />
        </View>
        <TextInputField
          label={t('shopping.item.note')}
          placeholder={t('shopping.item.notePlaceholder')}
          value={note}
          onChangeText={onNote}
          maxLength={NOTE_MAX_LENGTH}
          testID="shopping-item-note"
        />
        <View style={styles.actions}>
          <Button
            label={t('shopping.item.save')}
            onPress={onSave}
            isDisabled={!!amountError}
            testID="shopping-item-save"
          />
          <Button
            label={t('shopping.item.delete')}
            variant="ghost"
            icon="trash"
            onPress={onDelete}
            testID="shopping-item-delete"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
