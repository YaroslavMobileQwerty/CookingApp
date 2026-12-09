import { type ComponentRef, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, type TextInput, View } from 'react-native';

import { NOTEBOOK_NOTE_MAX_LENGTH } from '~/domain/notebook/types';
import { Button } from '~/shared/ui/components/Button';
import { useFormScroll } from '~/shared/ui/components/FormScroll';
import { HandwrittenInput } from '~/shared/ui/components/HandwrittenInput';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { RowEditorProps } from './types';

const MINUTES_MAX_LENGTH = 3;

// E8 · the handwritten field under a row: the new title, an ingredient's name, amount and unit, a
// step's text and minutes, or a note in the margin. «Готово» keeps it, «Скасувати» drops it; the
// keyboard's «Готово» in the last field keeps it too.
export const RowEditor = ({
  value,
  onChange,
  unitLabel,
  onUnitPress,
  canSubmit,
  onDone,
  onCancel,
  testID,
}: RowEditorProps) => {
  const { t } = useTranslation();
  const formScroll = useFormScroll();
  const editorRef = useRef<ComponentRef<typeof View>>(null);
  const amountRef = useRef<ComponentRef<typeof TextInput>>(null);

  // The whole editor, its buttons included, stays above the keyboard: under it, a tap on
  // «Готово» would only close the keyboard.
  useEffect(() => {
    formScroll?.reveal(editorRef);
  }, [formScroll]);

  const submit = () => {
    if (canSubmit) onDone();
  };

  const fields = () => {
    switch (value.kind) {
      case 'title':
        return (
          <HandwrittenInput
            placeholder={t('notebook.titlePlaceholder')}
            value={value.title}
            onChangeText={title => onChange({ ...value, title })}
            returnKeyType="done"
            onSubmitEditing={submit}
            autoFocus
            testID={`${testID}-title`}
          />
        );
      case 'ingredient': {
        const hasAmount = value.unit !== 'toTaste';
        return (
          <>
            <HandwrittenInput
              placeholder={t('editor.ingredients.name')}
              value={value.name}
              onChangeText={name => onChange({ ...value, name })}
              returnKeyType={hasAmount ? 'next' : 'done'}
              submitBehavior={hasAmount ? 'submit' : 'blurAndSubmit'}
              onSubmitEditing={hasAmount ? () => amountRef.current?.focus() : submit}
              autoFocus
              testID={`${testID}-name`}
            />
            <View style={styles.quantity}>
              {hasAmount && (
                <View style={styles.amount}>
                  <HandwrittenInput
                    ref={amountRef}
                    placeholder={t('editor.ingredients.amount')}
                    value={value.amountText}
                    onChangeText={amountText => onChange({ ...value, amountText })}
                    keyboardType="numbers-and-punctuation"
                    returnKeyType="done"
                    onSubmitEditing={submit}
                    testID={`${testID}-amount`}
                  />
                </View>
              )}
              <Pressable
                onPress={onUnitPress}
                accessibilityRole="button"
                accessibilityLabel={t('editor.ingredients.unit', { unit: unitLabel })}
                style={styles.unit}
                testID={`${testID}-unit`}
              >
                <StyledText variant="note" accent>
                  {unitLabel}
                </StyledText>
              </Pressable>
            </View>
          </>
        );
      }
      case 'step':
        return (
          <>
            <HandwrittenInput
              placeholder={t('notebook.stepPlaceholder')}
              value={value.text}
              onChangeText={text => onChange({ ...value, text })}
              isMultiline
              autoFocus
              testID={`${testID}-text`}
            />
            <View style={styles.amount}>
              <HandwrittenInput
                placeholder={t('notebook.minutesPlaceholder')}
                value={value.minutesText}
                onChangeText={text => onChange({ ...value, minutesText: text.replace(/\D/g, '') })}
                maxLength={MINUTES_MAX_LENGTH}
                keyboardType="number-pad"
                returnKeyType="done"
                onSubmitEditing={submit}
                testID={`${testID}-minutes`}
              />
            </View>
          </>
        );
      case 'note':
        return (
          <HandwrittenInput
            placeholder={t('notebook.notePlaceholder')}
            value={value.text}
            onChangeText={text => onChange({ ...value, text })}
            maxLength={NOTEBOOK_NOTE_MAX_LENGTH}
            isMultiline
            autoFocus
            testID={`${testID}-note`}
          />
        );
    }
  };

  return (
    <View ref={editorRef} style={styles.editor}>
      {fields()}
      <View style={styles.buttons}>
        <Button
          label={t('notebook.done')}
          size="md"
          onPress={onDone}
          isDisabled={!canSubmit}
          testID={`${testID}-done`}
        />
        <Button
          label={t('notebook.cancel')}
          variant="ghost"
          size="md"
          onPress={onCancel}
          testID={`${testID}-cancel`}
        />
      </View>
    </View>
  );
};
