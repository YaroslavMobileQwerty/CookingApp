import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { formatNumber } from '~/domain/units/format';
import { parseAmount } from '~/domain/units/parse';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Icon } from '~/shared/ui/icons/Icon';
import { ProductSuggestions } from '~/widgets/ProductSuggestions';

import styles, { UNIT_CHEVRON_SIZE } from './styles';
import type { IngredientRowProps } from './types';

// E3 · one ingredient on one line: name, amount, unit with its arrow, and «Видалити» (decision of
// 07.12.2026: the row menu and «Необов'язковий» are gone; one line since 08.12.2026). The amount is typed as text (`1/2`, `0,5`) and
// reported once it reads as a number.
export const IngredientRow = ({
  ingredient,
  unitLabel,
  handle,
  isFocused,
  suggestions,
  onChangeName,
  onPickSuggestion,
  onChangeAmount,
  onUnitPress,
  onDelete,
}: IngredientRowProps) => {
  const { t, i18n } = useTranslation();
  const [amountText, setAmountText] = useState(
    ingredient.amount === null ? '' : formatNumber(ingredient.amount, i18n.language),
  );
  const isToTaste = ingredient.unit === 'toTaste';

  const changeAmount = (text: string) => {
    setAmountText(text);
    const amount = parseAmount(text);
    if (amount !== undefined) onChangeAmount(amount);
  };

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        {handle}
        <View style={styles.name}>
          <TextInputField
            placeholder={t('editor.ingredients.name')}
            value={ingredient.name}
            onChangeText={onChangeName}
            autoFocus={isFocused}
            returnKeyType="next"
            isCompact
            testID={`ingredient-name-${ingredient.id}`}
          />
        </View>
        {!isToTaste && (
          <View style={styles.amount}>
            <TextInputField
              placeholder={t('editor.ingredients.amountShort')}
              accessibilityLabel={t('editor.ingredients.amount')}
              value={amountText}
              onChangeText={changeAmount}
              keyboardType="numbers-and-punctuation"
              returnKeyType="next"
              onSubmitEditing={onUnitPress}
              isCompact
              testID={`ingredient-amount-${ingredient.id}`}
            />
          </View>
        )}
        <Pressable
          onPress={onUnitPress}
          accessibilityRole="button"
          accessibilityLabel={t('editor.ingredients.unit', { unit: unitLabel })}
          style={styles.unit}
          testID={`ingredient-unit-${ingredient.id}`}
        >
          <View style={styles.unitText}>
            <StyledText variant="caption" numberOfLines={1} isLifted>
              {unitLabel}
            </StyledText>
          </View>
          <Icon name="chevdown" size={UNIT_CHEVRON_SIZE} intent="secondary" />
        </Pressable>
        <IconButton
          icon="trash"
          size="sm"
          accessibilityLabel={t('editor.ingredients.remove', {
            name: ingredient.name || t('editor.ingredients.name'),
          })}
          onPress={onDelete}
          testID={`ingredient-delete-${ingredient.id}`}
        />
      </View>
      <View style={styles.suggestions}>
        <ProductSuggestions
          suggestions={suggestions}
          onPick={onPickSuggestion}
          query={ingredient.name}
          testID={`ingredient-suggestions-${ingredient.id}`}
        />
      </View>
    </View>
  );
};
