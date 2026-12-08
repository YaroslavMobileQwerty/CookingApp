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

import styles from './styles';
import type { IngredientRowProps } from './types';

// E3 · one ingredient: name, amount, unit with its arrow, and «Видалити» (decision of 07.12.2026:
// the row menu and «Необов'язковий» are gone). The amount is typed as text (`1/2`, `0,5`) and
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
    <View style={styles.row}>
      {handle}
      <View style={styles.fields}>
        <TextInputField
          placeholder={t('editor.ingredients.name')}
          value={ingredient.name}
          onChangeText={onChangeName}
          autoFocus={isFocused}
          returnKeyType="next"
          testID={`ingredient-name-${ingredient.id}`}
        />
        <ProductSuggestions
          suggestions={suggestions}
          onPick={onPickSuggestion}
          testID={`ingredient-suggestions-${ingredient.id}`}
        />
        <View style={styles.quantity}>
          {!isToTaste && (
            <View style={styles.amount}>
              <TextInputField
                placeholder={t('editor.ingredients.amount')}
                value={amountText}
                onChangeText={changeAmount}
                keyboardType="numbers-and-punctuation"
                returnKeyType="next"
                onSubmitEditing={onUnitPress}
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
            <StyledText variant="body">{unitLabel}</StyledText>
            <Icon name="chevdown" intent="secondary" />
          </Pressable>
        </View>
      </View>
      <IconButton
        icon="trash"
        accessibilityLabel={t('editor.ingredients.remove', {
          name: ingredient.name || t('editor.ingredients.name'),
        })}
        onPress={onDelete}
        testID={`ingredient-delete-${ingredient.id}`}
      />
    </View>
  );
};
