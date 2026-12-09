import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import {
  changeFor,
  editCounts,
  isSameAsOriginal,
  noteFor,
  revertChange,
  revertNote,
  setEdit,
  targetKey,
} from '~/domain/notebook/applyEdits';
import { type EditHistory, record, redo, startHistory, undo } from '~/domain/notebook/history';
import {
  NOTEBOOK_NOTE_MAX_LENGTH,
  type IngredientValue,
  type NotebookEdit,
  type NotebookEditKind,
  type NotebookTarget,
  type StepValue,
} from '~/domain/notebook/types';
import type { Ingredient, Step } from '~/domain/recipe/types';
import { formatNumber } from '~/domain/units/format';
import { parseAmount } from '~/domain/units/parse';
import type { Unit } from '~/domain/units/types';
import { useSaveNotebook } from '~/shared/api/mutations/saveNotebook';
import { useRecipe } from '~/shared/api/queries/recipes';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { track } from '~/shared/services/analytics';
import { newLocalId } from '~/shared/services/ids';
import { type OpenNotebook, openNotebook } from '~/shared/services/notebook';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { UnitSheet } from '~/widgets/UnitSheet';

import { NotebookRow } from './sections/NotebookRow';
import { OriginalToggle } from './sections/OriginalToggle';
import { RowEditor } from './sections/RowEditor';
import { RowMenu } from './sections/RowMenu';
import type { RowMenuItem } from './sections/RowMenu/types';
import type { RowDraft } from './sections/RowEditor/types';
import { NotebookCloseSheet } from './sheets/NotebookCloseSheet';
import type { NotebookCloseChoice } from './sheets/NotebookCloseSheet/types';
import styles from './styles';

const SECONDS_IN_MINUTE = 60;

type WriteMode = 'replace' | 'note' | 'add';

interface Writing {
  target: NotebookTarget;
  mode: WriteMode;
  draft: RowDraft;
}

// The row (or its note) whose menu is open.
interface Selection {
  target: NotebookTarget;
  isNote: boolean;
}

const NOTE_PREFIX = 'note:';

const minutesText = (durationSec: number | undefined) =>
  durationSec ? String(Math.round(durationSec / SECONDS_IN_MINUTE)) : '';

const rowTestID = (target: NotebookTarget) =>
  target.kind === 'title' ? 'title' : `${target.kind}-${target.id}`;

const selectionKey = ({ target, isNote }: Selection) =>
  `${isNote ? NOTE_PREFIX : ''}${targetKey(target)}`;

const isSelectionOf = (selection: Selection | null, target: NotebookTarget, isNote: boolean) =>
  selection !== null &&
  selection.isNote === isNote &&
  targetKey(selection.target) === targetKey(target);

// D1 opens the page on a row: `focus` is `targetKey`, with `note:` in front for the row's note.
const selectionFromFocus = (focus: string | undefined): Selection | null => {
  if (!focus) return null;
  const isNote = focus.startsWith(NOTE_PREFIX);
  const key = isNote ? focus.slice(NOTE_PREFIX.length) : focus;
  if (key === 'title') return { target: { kind: 'title' }, isNote };
  const [kind, ...rest] = key.split(':');
  const id = rest.join(':');
  if ((kind === 'ingredient' || kind === 'step') && id) return { target: { kind, id }, isNote };
  return null;
};

const SCREEN = 'E8';
const LOAD_FAILED = 'load_failed';

// E8 · Зошит (docs/06-interactions/E-create.md): the recipe as print with my handwriting over it.
// Edits stay on this page until «Зберегти в мою книгу».
export const NotebookScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { theme } = useUnistyles();
  // D1 «Рукописна нотатка»: `focus` opens the page with that row already selected.
  const { id, focus } = useLocalSearchParams<{ id: string; focus?: string }>();
  const query = useRecipe(id);
  const save = useSaveNotebook();
  const { guardBook } = useLimitGates();
  const [notebook, setNotebook] = useState<OpenNotebook | null>(null);
  const [history, setHistory] = useState<EditHistory>(() => startHistory([]));
  const [isOriginal, setIsOriginal] = useState(false);
  const [selected, setSelected] = useState<Selection | null>(() => selectionFromFocus(focus));
  // The selected row's line or note: the menu lies next to it.
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const [writing, setWriting] = useState<Writing | null>(null);
  const [isUnitOpen, setIsUnitOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // The page opens once the recipe is on the device; edits never restart on a refetch.
  const recipe = query.data;
  if (recipe && notebook === null) {
    const opened = openNotebook(recipe);
    setNotebook(opened);
    setHistory(startHistory(opened.edits));
  }

  const header = (
    <View style={styles.header}>
      <IconButton
        icon="close"
        accessibilityLabel={t('common.a11y.close')}
        onPress={() => router.back()}
        testID="notebook-close"
      />
    </View>
  );

  if (query.isPending)
    return (
      <Screen lined hasTopInset hasBottomInset testID="screen-E8">
        {header}
        <View style={styles.loading} testID="notebook-loading">
          <Skeleton height={theme.metrics.listItem} />
        </View>
      </Screen>
    );

  if (query.isError)
    return (
      <Screen lined hasTopInset hasBottomInset testID="screen-E8">
        {header}
        <View style={styles.centered}>
          <ErrorState
            icon="book"
            title={t('recipe.error')}
            isRetrying={query.isFetching}
            onRetry={() => {
              track('retry_tapped', { screen: SCREEN, error_code: LOAD_FAILED });
              void query.refetch();
            }}
            testID="notebook-error"
          />
        </View>
      </Screen>
    );

  if (!recipe || !notebook)
    return (
      <Screen lined hasTopInset hasBottomInset testID="screen-E8">
        {header}
        <View style={styles.centered}>
          <EmptyState
            icon="book"
            title={t('recipe.unavailable.title')}
            message={t('recipe.unavailable.message')}
            action={{ label: t('common.a11y.back'), onPress: () => router.back() }}
            testID="notebook-unavailable"
          />
        </View>
      </Screen>
    );

  const { snapshot } = notebook;
  const edits = history.present;
  const shown = isOriginal ? [] : edits;
  const isDirty = JSON.stringify(edits) !== JSON.stringify(notebook.edits);

  // An edit that changes nothing («Готово» on an untouched field) closes the field and leaves no
  // step to undo.
  const commit = (next: NotebookEdit[]) => {
    if (JSON.stringify(next) !== JSON.stringify(edits))
      setHistory(current => record(current, next));
    setSelected(null);
    setWriting(null);
  };

  const reportMade = (kind: NotebookEditKind, target: NotebookTarget) =>
    track('notebook_edit_made', { kind, target: target.kind });
  const reportReverted = (kind: NotebookEditKind, target: NotebookTarget) =>
    track('notebook_edit_reverted', { kind, target: target.kind });

  const unitLabel = (unit: Unit, amount: number | null = 1) =>
    t(`units.${unit}`, { count: amount ?? 1 });

  const ingredientText = (value: Pick<Ingredient, 'name' | 'amount' | 'unit'>) =>
    t('cooking.ingredient', { name: value.name, quantity: format.quantity(value) });

  const stepText = (value: StepValue) =>
    value.durationSec
      ? t('notebook.stepWithTime', { text: value.text, time: format.duration(value.durationSec) })
      : value.text;

  const ingredientDraft = (value?: Pick<Ingredient, 'name' | 'amount' | 'unit'>): RowDraft => ({
    kind: 'ingredient',
    name: value?.name ?? '',
    amountText:
      value?.amount === undefined || value.amount === null
        ? ''
        : formatNumber(value.amount, i18n.language),
    unit: value?.unit ?? 'g',
  });

  const stepDraft = (value?: { text: string; durationSec?: number }): RowDraft => ({
    kind: 'step',
    text: value?.text ?? '',
    minutesText: minutesText(value?.durationSec),
  });

  // The value the row shows now: my replacement, or the original.
  const replaceDraft = (target: NotebookTarget): RowDraft => {
    const change = changeFor(edits, target);
    const value = change && change.kind !== 'strike' ? change.value : undefined;
    if (target.kind === 'title')
      return { kind: 'title', title: value?.kind === 'title' ? value.title : snapshot.title };
    if (target.kind === 'ingredient') {
      if (value?.kind === 'ingredient') return ingredientDraft(value);
      return ingredientDraft(snapshot.ingredients.find(item => item.id === target.id));
    }
    if (value?.kind === 'step') return stepDraft(value);
    const step = snapshot.steps.find(item => item.id === target.id);
    return stepDraft(step && { text: step.text || step.title, durationSec: step.durationSec });
  };

  const startWriting = (target: NotebookTarget, mode: WriteMode, draft: RowDraft) => {
    setSelected(null);
    setWriting({ target, mode, draft });
  };

  const startReplace = (target: NotebookTarget) => {
    reportMade('replace', target);
    startWriting(
      target,
      changeFor(edits, target)?.kind === 'add' ? 'add' : 'replace',
      replaceDraft(target),
    );
  };

  const strike = (target: NotebookTarget) => {
    if (target.kind === 'title') return;
    reportMade('strike', target);
    commit(setEdit(edits, { kind: 'strike', target }));
  };

  const startNote = (target: NotebookTarget) => {
    reportMade('note', target);
    startWriting(target, 'note', { kind: 'note', text: noteFor(edits, target) ?? '' });
  };

  const startAdd = (kind: 'ingredient' | 'step') => {
    const target: NotebookTarget = { kind, id: newLocalId(kind) };
    reportMade('add', target);
    startWriting(target, 'add', kind === 'ingredient' ? ingredientDraft() : stepDraft());
  };

  const draftEdit = (current: Writing): NotebookEdit | null => {
    const { draft, target, mode } = current;
    switch (draft.kind) {
      case 'note': {
        const text = draft.text.trim();
        return text
          ? { kind: 'note', target, text: text.slice(0, NOTEBOOK_NOTE_MAX_LENGTH) }
          : null;
      }
      case 'title': {
        const title = draft.title.trim();
        return title ? { kind: 'replace', target, value: { kind: 'title', title } } : null;
      }
      case 'ingredient': {
        const amount = draft.unit === 'toTaste' ? null : parseAmount(draft.amountText);
        if (
          !draft.name.trim() ||
          amount === undefined ||
          (amount === null && draft.unit !== 'toTaste')
        )
          return null;
        const value: IngredientValue = {
          kind: 'ingredient',
          name: draft.name,
          amount,
          unit: draft.unit,
        };
        if (target.kind !== 'ingredient') return null;
        return mode === 'add' ? { kind: 'add', target, value } : { kind: 'replace', target, value };
      }
      case 'step': {
        if (!draft.text.trim() || target.kind !== 'step') return null;
        const value: StepValue = {
          kind: 'step',
          text: draft.text,
          durationSec: draft.minutesText
            ? Number(draft.minutesText) * SECONDS_IN_MINUTE
            : undefined,
        };
        return mode === 'add' ? { kind: 'add', target, value } : { kind: 'replace', target, value };
      }
    }
  };

  const pendingEdit = writing ? draftEdit(writing) : null;

  const finishWriting = () => {
    if (!pendingEdit || !writing) return;
    if (isSameAsOriginal(snapshot, pendingEdit)) commit(revertChange(edits, writing.target));
    else commit(setEdit(edits, pendingEdit));
  };

  const cancelWriting = () => {
    if (!writing) return;
    const kind: NotebookEditKind = writing.mode === 'note' ? 'note' : writing.mode;
    reportReverted(kind, writing.target);
    setWriting(null);
  };

  const revert = (target: NotebookTarget) => {
    const change = changeFor(edits, target);
    if (!change) return;
    reportReverted(change.kind, target);
    commit(revertChange(edits, target));
  };

  const removeNote = (target: NotebookTarget) => {
    reportReverted('note', target);
    commit(revertNote(edits, target));
  };

  const go = (direction: 'undo' | 'redo') => {
    track('notebook_undo_tapped', { direction });
    setWriting(null);
    setSelected(null);
    setHistory(current => (direction === 'undo' ? undo(current) : redo(current)));
  };

  const toggleOriginal = () => {
    const next = !isOriginal;
    setIsOriginal(next);
    setSelected(null);
    setWriting(null);
    track('notebook_original_toggled', { recipe_id: recipe.id, shown: next });
  };

  // The first save adds a recipe to the book: past its limit J1 opens, and the copy is saved after
  // a purchase. Later saves change the same copy.
  const handleSave = () => {
    if (notebook.copyId) void saveNow();
    else guardBook(() => void saveNow());
  };

  const saveNow = async () => {
    const copy = await save.mutateAsync({ notebook, edits });
    const counts = editCounts(edits);
    track('notebook_saved', {
      parent_recipe_id: snapshot.id,
      edits_count: counts.edits,
      notes_count: counts.notes,
    });
    if (notebook.copyId) {
      router.back();
      return;
    }
    // My copy takes the place of the original's D1 under this page, so «Назад» from the copy goes
    // where the original was opened from, not to the same recipe a second time.
    if (router.canDismiss()) router.dismiss();
    router.replace({ pathname: '/recipe/[id]', params: { id: copy.id } });
  };

  const handleClose = () => {
    if (isDirty) setIsClosing(true);
    else router.back();
  };

  const handleCloseChoice = (choice: NotebookCloseChoice) => {
    track('notebook_closed', { choice, edits_count: editCounts(edits).edits });
    setIsClosing(false);
    if (choice === 'save') handleSave();
    if (choice === 'discard') router.back();
  };

  // E8 · the menu of the selected row: what can be done to a printed line, or to my edit or note.
  const menuItems = ({ target, isNote }: Selection): RowMenuItem[] => {
    const key = rowTestID(target);
    if (isNote)
      return [
        {
          label: t('notebook.change'),
          icon: 'pen',
          onPress: () => startNote(target),
          testID: `${key}-note-change`,
        },
        {
          label: t('notebook.revert'),
          icon: 'back',
          onPress: () => removeNote(target),
          testID: `${key}-note-revert`,
        },
      ];
    if (changeFor(edits, target))
      return [
        {
          label: t('notebook.change'),
          icon: 'pen',
          onPress: () => startReplace(target),
          testID: `${key}-change`,
        },
        {
          label: t('notebook.revert'),
          icon: 'back',
          onPress: () => revert(target),
          testID: `${key}-revert`,
        },
      ];
    return [
      {
        label: t('notebook.replace'),
        icon: 'pen',
        onPress: () => startReplace(target),
        testID: `${key}-replace`,
      },
      ...(target.kind === 'title'
        ? []
        : [
            {
              label: t('notebook.strike'),
              icon: 'strike' as const,
              onPress: () => strike(target),
              testID: `${key}-strike`,
            },
          ]),
      {
        label: t('notebook.note'),
        icon: 'note',
        onPress: () => startNote(target),
        testID: `${key}-note-add`,
      },
    ];
  };

  const select = (target: NotebookTarget, isNote: boolean) => {
    if (isOriginal || writing) return;
    setSelected(current => (isSelectionOf(current, target, isNote) ? null : { target, isNote }));
  };

  const rowProps = (target: NotebookTarget, testID: string) => {
    const key = targetKey(target);
    const change = changeFor(shown, target);
    const isWriting = writing !== null && targetKey(writing.target) === key;
    return {
      note: noteFor(shown, target),
      isStruck:
        change?.kind === 'strike' ||
        change?.kind === 'replace' ||
        (isWriting && writing.mode === 'replace'),
      isSelected: isSelectionOf(selected, target, false),
      isNoteSelected: isSelectionOf(selected, target, true),
      editor:
        isWriting && writing ? (
          <RowEditor
            value={writing.draft}
            onChange={draft => setWriting({ ...writing, draft })}
            unitLabel={writing.draft.kind === 'ingredient' ? unitLabel(writing.draft.unit) : ''}
            onUnitPress={() => setIsUnitOpen(true)}
            canSubmit={pendingEdit !== null}
            onDone={finishWriting}
            onCancel={cancelWriting}
            testID={`${testID}-editor`}
          />
        ) : undefined,
      onPress: () => select(target, false),
      onNotePress: () => select(target, true),
      testID,
    };
  };

  const handwrittenFor = (target: NotebookTarget): string | undefined => {
    const change = changeFor(shown, target);
    if (!change || change.kind === 'strike') return undefined;
    const { value } = change;
    if (value.kind === 'title') return value.title;
    if (value.kind === 'ingredient') return ingredientText(value);
    return stepText(value);
  };

  const addedRows = (kind: 'ingredient' | 'step') =>
    shown.filter(
      (edit): edit is Extract<NotebookEdit, { kind: 'add' }> =>
        edit.kind === 'add' && edit.target.kind === kind,
    );

  const pendingAdd = (kind: 'ingredient' | 'step') =>
    writing?.mode === 'add' && writing.target.kind === kind && !changeFor(edits, writing.target) ? (
      <NotebookRow anchorRef={anchorRef} {...rowProps(writing.target, `${kind}-new`)} />
    ) : null;

  const titleTarget: NotebookTarget = { kind: 'title' };
  const ingredientRow = (ingredient: Ingredient) => {
    const target: NotebookTarget = { kind: 'ingredient', id: ingredient.id };
    return (
      <NotebookRow
        anchorRef={anchorRef}
        key={ingredient.id}
        printed={ingredient.name}
        printedMeta={format.quantity(ingredient)}
        handwritten={handwrittenFor(target)}
        {...rowProps(target, `ingredient-${ingredient.id}`)}
      />
    );
  };
  const stepRow = (step: Step) => {
    const target: NotebookTarget = { kind: 'step', id: step.id };
    return (
      <NotebookRow
        anchorRef={anchorRef}
        key={step.id}
        printed={step.text || step.title}
        printedMeta={step.durationSec ? format.duration(step.durationSec) : undefined}
        handwritten={handwrittenFor(target)}
        {...rowProps(target, `step-${step.id}`)}
      />
    );
  };

  return (
    <Screen lined hasTopInset hasBottomInset testID="screen-E8">
      <View style={styles.header}>
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          onPress={handleClose}
          testID="notebook-close"
        />
        <View style={styles.spacer} />
        <OriginalToggle
          label={t('notebook.original')}
          accessibilityLabel={isOriginal ? t('notebook.showEdits') : t('notebook.showOriginal')}
          isOn={isOriginal}
          onPress={toggleOriginal}
          testID="notebook-original"
        />
        <IconButton
          icon="back"
          accessibilityLabel={t('notebook.undo')}
          onPress={() => go('undo')}
          isDisabled={history.past.length === 0}
          testID="notebook-undo"
        />
        <IconButton
          icon="chev"
          accessibilityLabel={t('notebook.redo')}
          onPress={() => go('redo')}
          isDisabled={history.future.length === 0}
          testID="notebook-redo"
        />
      </View>
      <FormScroll testID="notebook-scroll">
        <View style={styles.content}>
          <NotebookRow
            anchorRef={anchorRef}
            printed={snapshot.title}
            handwritten={handwrittenFor(titleTarget)}
            isHeading
            {...rowProps(titleTarget, 'title')}
          />
          <View style={styles.section}>
            <StyledText variant="titleSm" accent accessibilityRole="header">
              {t('recipe.ingredients')}
            </StyledText>
            {snapshot.ingredients.map(ingredientRow)}
            {addedRows('ingredient').map(edit => (
              <NotebookRow
                anchorRef={anchorRef}
                key={edit.target.id}
                handwritten={handwrittenFor(edit.target)}
                {...rowProps(edit.target, `ingredient-${edit.target.id}`)}
              />
            ))}
            {pendingAdd('ingredient')}
            {!isOriginal && (
              <Button
                label={t('notebook.addIngredient')}
                icon="plus"
                variant="ghost"
                size="md"
                onPress={() => startAdd('ingredient')}
                isDisabled={writing !== null}
                testID="notebook-add-ingredient"
              />
            )}
          </View>
          <View style={styles.section}>
            <StyledText variant="titleSm" accent accessibilityRole="header">
              {t('recipe.steps')}
            </StyledText>
            {snapshot.steps.map(stepRow)}
            {addedRows('step').map(edit => (
              <NotebookRow
                anchorRef={anchorRef}
                key={edit.target.id}
                handwritten={handwrittenFor(edit.target)}
                {...rowProps(edit.target, `step-${edit.target.id}`)}
              />
            ))}
            {pendingAdd('step')}
            {!isOriginal && (
              <Button
                label={t('notebook.addStep')}
                icon="plus"
                variant="ghost"
                size="md"
                onPress={() => startAdd('step')}
                isDisabled={writing !== null}
                testID="notebook-add-step"
              />
            )}
          </View>
        </View>
      </FormScroll>
      <View style={styles.footer}>
        <Button
          label={t('notebook.save')}
          onPress={handleSave}
          isDisabled={edits.length === 0 || writing !== null}
          isLoading={save.isPending}
          testID="notebook-save"
        />
      </View>
      <UnitSheet
        isOpen={isUnitOpen}
        selected={writing?.draft.kind === 'ingredient' ? writing.draft.unit : 'g'}
        labelOf={unit => unitLabel(unit)}
        onSelect={unit => {
          if (writing?.draft.kind === 'ingredient')
            setWriting({
              ...writing,
              draft: {
                ...writing.draft,
                unit,
                amountText: unit === 'toTaste' ? '' : writing.draft.amountText,
              },
            });
          setIsUnitOpen(false);
        }}
        onDismiss={() => setIsUnitOpen(false)}
      />
      <NotebookCloseSheet isOpen={isClosing} onChoice={handleCloseChoice} />
      {selected && (!selected.isNote || noteFor(edits, selected.target)) && (
        <RowMenu
          key={selectionKey(selected)}
          anchor={anchorRef}
          items={menuItems(selected)}
          onDismiss={() => setSelected(null)}
          testID={`${rowTestID(selected.target)}${selected.isNote ? '-note' : ''}-actions`}
        />
      )}
    </Screen>
  );
};
