import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { DottedRow } from '~/shared/ui/components/DottedRow';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { RecipeIngredientsProps } from './types';

// D1 · «Порції та інгредієнти»: the servings recount the amounts in place; a tap on a row marks
// it «є вдома»; the cart puts the rest on the shopping list.
export const RecipeIngredients = ({
  servings,
  canDecrease,
  canIncrease,
  rows,
  checked,
  onServings,
  onToggle,
  onAddToShopping,
  struck = [],
  note,
}: RecipeIngredientsProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <View style={styles.title}>
          <StyledText variant="titleSm" accent accessibilityRole="header">
            {t('recipe.ingredients')}
          </StyledText>
        </View>
        <Stepper
          value={String(servings)}
          caption={t('cooking.prep.servings', { count: servings })}
          onDecrease={() => onServings(-1)}
          onIncrease={() => onServings(1)}
          canDecrease={canDecrease}
          canIncrease={canIncrease}
          testID="recipe-servings"
        />
        <IconButton
          icon="cart"
          accessibilityLabel={t('recipe.toShopping')}
          onPress={onAddToShopping}
          testID="recipe-to-shopping"
        />
      </View>
      {rows.map(row => (
        <View key={row.id}>
          {row.original && (
            <StyledText
              variant="bodySm"
              secondary
              isStruckThrough
              testID={`recipe-ingredient-original-${row.id}`}
            >
              {row.original}
            </StyledText>
          )}
          <DottedRow
            name={row.name}
            quantity={row.quantity}
            isHandwritten={row.isHandwritten}
            isChecked={checked.includes(row.id)}
            onToggle={isChecked => onToggle(row.id, isChecked)}
            testID={`recipe-ingredient-${row.id}`}
          />
          {row.note && (
            <StyledText variant="note" accent testID={`recipe-ingredient-note-${row.id}`}>
              {row.note}
            </StyledText>
          )}
        </View>
      ))}
      {struck.map(row => (
        <StyledText
          key={row.id}
          variant="bodySm"
          secondary
          isStruckThrough
          testID={`recipe-ingredient-struck-${row.id}`}
        >
          {row.text}
        </StyledText>
      ))}
      {note &&
        (note.onPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('notebook.noteLabel', { note: note.text })}
            onPress={note.onPress}
            style={({ pressed }) => [styles.note, pressed && styles.pressed]}
            testID="recipe-note"
          >
            <StyledText variant="note" accent>
              {note.text}
            </StyledText>
          </Pressable>
        ) : (
          <View style={styles.note} testID="recipe-note">
            <StyledText variant="note" accent>
              {note.text}
            </StyledText>
          </View>
        ))}
    </View>
  );
};
