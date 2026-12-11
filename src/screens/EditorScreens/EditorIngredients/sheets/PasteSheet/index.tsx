import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { ParsedIngredientLine } from '~/domain/units/parse';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { PasteSheetProps } from './types';

export const PASTE_SHEET = 'sheet_ingredients_paste';

// E3 «Вставити списком»: a text field, «Розібрати» shows what was read with the unread lines
// marked and headings («Заправка:») greyed, «Додати N» adds the rows to the end of the list.
export const PasteSheet = ({ isOpen, parse, onParsed, onAdd, onDismiss }: PasteSheetProps) => {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [lines, setLines] = useState<ParsedIngredientLine[] | null>(null);

  const [wasOpen, setWasOpen] = useState(isOpen);

  // A closed sheet forgets the text.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) {
      setText('');
      setLines(null);
    }
  }

  const parsed = lines?.filter(line => line.parsed !== null) ?? [];

  const handleParse = () => {
    const next = parse(text);
    setLines(next);
    onParsed(next);
  };

  return (
    <BottomSheet code={PASTE_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="paste-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.ingredients.pasteTitle')}
        </StyledText>
        <TextInputField
          placeholder={t('editor.ingredients.pastePlaceholder')}
          value={text}
          onChangeText={value => {
            setText(value);
            setLines(null);
          }}
          isMultiline
          testID="paste-text"
        />
        {lines ? (
          <>
            <View style={styles.preview} testID="paste-preview">
              {lines.map((line, index) => (
                <StyledText
                  key={`${index}-${line.line}`}
                  variant="body"
                  danger={line.parsed === null && !line.isHeading}
                  secondary={line.isHeading}
                >
                  {line.parsed === null && !line.isHeading
                    ? t('editor.ingredients.pasteUnread', { line: line.line })
                    : line.line}
                </StyledText>
              ))}
            </View>
            <Button
              label={t('editor.ingredients.pasteAdd', { count: parsed.length })}
              onPress={() => onAdd(parsed)}
              isDisabled={parsed.length === 0}
              testID="paste-add"
            />
          </>
        ) : (
          <Button
            label={t('editor.ingredients.pasteParse')}
            onPress={handleParse}
            isDisabled={text.trim().length === 0}
            testID="paste-parse"
          />
        )}
      </View>
    </BottomSheet>
  );
};
