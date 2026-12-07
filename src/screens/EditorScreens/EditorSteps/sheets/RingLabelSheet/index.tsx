import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DRAFT_LIMITS, RING_PRESETS } from '~/domain/recipe/draft';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Radio } from '~/shared/ui/components/Radio';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { RingLabelSheetProps } from './types';

export const RING_LABEL_SHEET = 'sheet_step_ring_label';

// E4 «Що написати, коли готово»: a preset call, which closes the sheet, or own text up to 14
// characters.
export const RingLabelSheet = ({
  isOpen,
  ringLabel,
  presetLabel,
  onSet,
  onDismiss,
}: RingLabelSheetProps) => {
  const { t } = useTranslation();
  const presets = RING_PRESETS.map(preset => presetLabel(preset));
  const isCustomNow = ringLabel !== undefined && !presets.includes(ringLabel);
  const [isCustom, setIsCustom] = useState(isCustomNow);
  const [custom, setCustom] = useState(isCustomNow ? (ringLabel ?? '') : '');

  const [wasOpen, setWasOpen] = useState(false);

  // Each opening starts from the step's call.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setIsCustom(isCustomNow);
      setCustom(isCustomNow ? (ringLabel ?? '') : '');
    }
  }

  return (
    <BottomSheet code={RING_LABEL_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="ring-label-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.stepsScreen.ring')}
        </StyledText>
        <View style={styles.options} accessibilityRole="radiogroup">
          {RING_PRESETS.map((preset, index) => (
            <Radio
              key={preset}
              label={presets[index] ?? ''}
              isSelected={!isCustom && ringLabel === presets[index]}
              onSelect={() => onSet(presets[index] ?? '', false)}
              testID={`ring-${preset}`}
            />
          ))}
          <Radio
            label={t('editor.stepsScreen.ringCustom')}
            isSelected={isCustom}
            onSelect={() => setIsCustom(true)}
            testID="ring-custom"
          />
        </View>
        {isCustom && (
          <>
            <TextInputField
              placeholder={t('editor.stepsScreen.ringCustomPlaceholder')}
              value={custom}
              onChangeText={setCustom}
              maxLength={DRAFT_LIMITS.ringLabel}
              autoFocus
              testID="ring-custom-text"
            />
            <Button
              label={t('editor.stepsScreen.durationSet')}
              onPress={() => onSet(custom.trim(), true)}
              isDisabled={custom.trim().length === 0}
              testID="ring-custom-set"
            />
          </>
        )}
      </View>
    </BottomSheet>
  );
};
