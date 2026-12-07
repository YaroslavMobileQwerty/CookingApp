import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  addIngredientGroup,
  appendIngredients,
  applyIngredientOrder,
  emptyIngredient,
  type IngredientListItem,
  ingredientListItems,
  linkIngredient,
  removeIngredient,
  renameIngredient,
  updateIngredient,
} from '~/domain/recipe/draft';
import { productName } from '~/domain/products/catalog';
import type { Ingredient } from '~/domain/recipe/types';
import { matchProducts } from '~/domain/search/match';
import { type ParsedIngredientLine, parseIngredientLines } from '~/domain/units/parse';
import { type Unit, UNITS } from '~/domain/units/types';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useDraft } from '~/shared/hooks/useDraft';
import { track } from '~/shared/services/analytics';
import { discardDraft } from '~/shared/services/book';
import { newLocalId } from '~/shared/services/ids';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { Screen } from '~/shared/ui/components/Screen';
import { EditorCloseSheet } from '~/widgets/EditorCloseSheet';
import type { EditorCloseChoice } from '~/widgets/EditorCloseSheet/types';
import { EditorHeader } from '~/widgets/EditorHeader';
import type { ProductSuggestion } from '~/widgets/ProductSuggestions/types';
import { SortableList } from '~/widgets/SortableList';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';
import { UnitSheet } from '~/widgets/UnitSheet';

import { GroupHeader } from './sections/GroupHeader';
import { IngredientRow } from './sections/IngredientRow';
import { IngredientMenuSheet } from './sheets/IngredientMenuSheet';
import { NoIngredientsSheet } from './sheets/NoIngredientsSheet';
import { PasteSheet } from './sheets/PasteSheet';

import styles from './styles';

const STEP = 'ingredients';
// E3 is the second editor screen.
const SCREENS_TO_LEAVE = 2;
// Counts that pick every plural form of a unit word for the paste parser.
const PLURAL_SAMPLES = [1, 2, 5, 1.5];

const itemKey = (item: IngredientListItem) =>
  item.kind === 'group' ? item.group.id : item.ingredient.id;

// E3 · Редактор: інгредієнти (docs/06-interactions/E-create.md). The row being typed in shows
// products from the catalogue in the recipe's language; a tap links the product and sets its
// typical unit. A name typed by hand stays unlinked: the server queues it and links it once the
// product exists (`product_queue`, docs/02-architecture.md).
export const EditorIngredientsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { draft, update } = useDraft(id);
  const showToast = useToastStore(state => state.show);
  const catalogue = useProductCatalogue();
  const [focusId, setFocusId] = useState<string | null>(null);
  // The row whose name is being typed: only it shows suggestions.
  const [typingId, setTypingId] = useState<string | null>(null);
  const [unitFor, setUnitFor] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [isPasting, setIsPasting] = useState(false);
  const [isWarning, setIsWarning] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const unitLabel = (unit: Unit, amount: number | null = 1) =>
    t(`units.${unit}`, { count: amount ?? 1 });

  // Every way a unit is written in the interface language, lower case, for «Розібрати».
  const unitWords = useMemo(() => {
    const words: Record<string, Unit> = {};
    UNITS.forEach(unit =>
      PLURAL_SAMPLES.forEach(count => {
        const word = t(`units.${unit}`, { count }).toLowerCase();
        words[word] = unit;
        words[word.replace(/\.$/, '')] = unit;
      }),
    );
    return words;
  }, [t]);

  if (!draft)
    return (
      <Screen hasTopInset testID="screen-E3">
        {null}
      </Screen>
    );

  const items = ingredientListItems(draft);
  const ingredientById = (ingredientId: string | null) =>
    draft.ingredients.find(ingredient => ingredient.id === ingredientId);
  const unitTarget = ingredientById(unitFor);
  const menuTarget = ingredientById(menuFor);

  const addIngredient = () => {
    const ingredient = emptyIngredient(newLocalId('ingredient'));
    update(current => appendIngredients(current, [ingredient]));
    setFocusId(ingredient.id);
    track('editor_ingredient_added', { method: 'manual' });
  };

  const addGroup = () => {
    const groupId = newLocalId('group');
    update(current => addIngredientGroup(current, groupId));
    setFocusId(groupId);
    track('editor_group_added');
  };

  const change = (ingredientId: string, values: Partial<Omit<Ingredient, 'id'>>) =>
    update(current => updateIngredient(current, ingredientId, values));

  const typeName = (ingredientId: string, name: string) => {
    setTypingId(ingredientId);
    update(current => renameIngredient(current, ingredientId, name));
  };

  const suggestionsFor = (ingredient: Ingredient): ProductSuggestion[] =>
    typingId === ingredient.id && !ingredient.productId
      ? matchProducts(catalogue.products, ingredient.name, draft.locale).map(product => ({
          id: product.id,
          name: productName(product, draft.locale),
        }))
      : [];

  // «Поле назви»: a tap on a suggestion puts in the product's name, links it and sets its typical
  // unit when the catalogue has one.
  const pickSuggestion = (ingredientId: string, suggestion: ProductSuggestion) => {
    setTypingId(null);
    const defaultUnit = catalogue.find(suggestion.id)?.defaultUnit;
    update(current => linkIngredient(current, ingredientId, { ...suggestion, defaultUnit }));
    track('editor_ingredient_matched', { product_id: suggestion.id });
  };

  const remove = (ingredient: Ingredient) => {
    const before = { ingredients: draft.ingredients, steps: draft.steps };
    update(current => removeIngredient(current, ingredient.id));
    track('editor_ingredient_removed');
    showToast(t('editor.removed'), {
      label: t('editor.undo'),
      onPress: () => update(current => ({ ...current, ...before })),
    });
  };

  const selectUnit = (unit: Unit) => {
    if (unitTarget) change(unitTarget.id, unit === 'toTaste' ? { unit, amount: null } : { unit });
    setUnitFor(null);
  };

  const parse = (text: string) => parseIngredientLines(text, unitWords);

  const handleParsed = (lines: ParsedIngredientLine[]) =>
    track('editor_ingredients_pasted', {
      lines_count: lines.length,
      parsed_count: lines.filter(line => line.parsed !== null).length,
    });

  const addParsed = (lines: ParsedIngredientLine[]) => {
    const added = lines.flatMap(line =>
      line.parsed
        ? [{ ...emptyIngredient(newLocalId('ingredient'), line.parsed.unit), ...line.parsed }]
        : [],
    );
    update(current => appendIngredients(current, added));
    setIsPasting(false);
    track('editor_ingredient_added', { method: 'paste' });
  };

  const goNext = () => {
    setIsWarning(false);
    track('editor_step_completed', { step: STEP });
    update(current => ({ ...current, step: 'steps' }));
    router.push({ pathname: '/editor/[id]/steps', params: { id: draft.id } });
  };

  const handleNext = () => {
    const hasIngredients = draft.ingredients.some(ingredient => ingredient.name.trim().length > 0);
    if (hasIngredients) goNext();
    else setIsWarning(true);
  };

  const handleBack = () => {
    update(current => ({ ...current, step: 'basics' }));
    router.back();
  };

  const handleClose = (choice: EditorCloseChoice) => {
    track('editor_closed', { step: STEP, choice });
    setIsClosing(false);
    if (choice === 'continue') return;
    router.dismiss(SCREENS_TO_LEAVE);
    if (choice === 'discard') discardDraft(draft.id);
  };

  const renderItem = (item: IngredientListItem, handle: React.ReactNode) => {
    if (item.kind === 'group') {
      const { group } = item;
      return (
        <GroupHeader
          name={group.name}
          isFocused={focusId === group.id}
          onChangeName={name =>
            update(current => ({
              ...current,
              ingredientGroups: current.ingredientGroups.map(entry =>
                entry.id === group.id ? { ...entry, name } : entry,
              ),
            }))
          }
          testID={`group-${group.id}`}
        />
      );
    }
    const { ingredient } = item;
    return (
      <SwipeToDelete
        onDelete={() => remove(ingredient)}
        deleteLabel={t('editor.remove')}
        testID={`ingredient-${ingredient.id}`}
      >
        <IngredientRow
          ingredient={ingredient}
          unitLabel={unitLabel(ingredient.unit, ingredient.amount)}
          handle={handle}
          isFocused={focusId === ingredient.id}
          suggestions={suggestionsFor(ingredient)}
          onChangeName={name => typeName(ingredient.id, name)}
          onPickSuggestion={suggestion => pickSuggestion(ingredient.id, suggestion)}
          onChangeAmount={amount => change(ingredient.id, { amount })}
          onUnitPress={() => setUnitFor(ingredient.id)}
          onMenuPress={() => setMenuFor(ingredient.id)}
        />
      </SwipeToDelete>
    );
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-E3">
      <EditorHeader step={STEP} onClose={() => setIsClosing(true)} onBack={handleBack} />
      <FormScroll testID="editor-ingredients">
        <SortableList
          items={items}
          keyOf={itemKey}
          isFixed={item => item.kind === 'group'}
          renderItem={renderItem}
          handleLabel={item =>
            t('editor.dragHandle', {
              name:
                item.kind === 'ingredient'
                  ? item.ingredient.name || t('editor.ingredients.name')
                  : item.group.name,
            })
          }
          moveUpLabel={t('editor.moveUp')}
          moveDownLabel={t('editor.moveDown')}
          onReorder={next => {
            update(current => applyIngredientOrder(current, next));
            track('editor_ingredients_reordered');
          }}
          testID="ingredient-list"
        />
        <View style={styles.actions}>
          <Button
            label={t('editor.ingredients.add')}
            icon="plus"
            variant="secondary"
            onPress={addIngredient}
            testID="ingredient-add"
          />
          <Button
            label={t('editor.ingredients.addGroup')}
            variant="ghost"
            onPress={addGroup}
            testID="ingredient-add-group"
          />
          <Button
            label={t('editor.ingredients.paste')}
            icon="paste"
            variant="ghost"
            onPress={() => {
              setIsPasting(true);
              track('editor_paste_opened');
            }}
            testID="ingredient-paste"
          />
        </View>
      </FormScroll>
      <View style={styles.footer}>
        <Button label={t('editor.next')} onPress={handleNext} testID="editor-next" />
      </View>
      <UnitSheet
        isOpen={unitTarget !== undefined}
        selected={unitTarget?.unit ?? 'g'}
        labelOf={unit => unitLabel(unit)}
        onSelect={selectUnit}
        onDismiss={() => setUnitFor(null)}
      />
      <IngredientMenuSheet
        isOpen={menuTarget !== undefined}
        isOptional={menuTarget?.optional ?? false}
        onToggleOptional={optional => {
          if (menuTarget) change(menuTarget.id, { optional });
        }}
        onDismiss={() => setMenuFor(null)}
      />
      <PasteSheet
        isOpen={isPasting}
        parse={parse}
        onParsed={handleParsed}
        onAdd={addParsed}
        onDismiss={() => setIsPasting(false)}
      />
      <NoIngredientsSheet
        isOpen={isWarning}
        onAdd={() => {
          setIsWarning(false);
          addIngredient();
        }}
        onContinue={goNext}
        onDismiss={() => setIsWarning(false)}
      />
      <EditorCloseSheet isOpen={isClosing} onChoice={handleClose} />
    </Screen>
  );
};
