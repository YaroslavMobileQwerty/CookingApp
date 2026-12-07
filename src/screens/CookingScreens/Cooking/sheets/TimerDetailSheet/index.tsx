import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { ADJUST_STEP_SEC, MIN_TIMER_SEC } from '~/domain/cooking/constants';
import { formatClock, formatOverdue } from '~/domain/cooking/timers';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';

import styles from './styles';
import type { TimerDetailSheetProps } from './types';

export const TIMER_DETAIL_SHEET = 'sheet_timer_detail';

// F3 · Таймер докладно. Running: «−1 хв» / «+1 хв», «Готово раніше», «Перейти до кроку»,
// «Скасувати таймер». Ringing (long press): «Готово» and «Ще хвилину».
export const TimerDetailSheet = ({
  isOpen,
  timer,
  stepText,
  ingredientLabels,
  notes,
  dishTitle,
  onMinus,
  onPlus,
  onFinishEarly,
  onCancel,
  onGoToStep,
  onAcknowledge,
  onExtend,
  onDismiss,
}: TimerDetailSheetProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const isRinging = timer?.status === 'ringing';
  // «−1 хв» is off when less than 70 s are left: a timer never drops below 10 s.
  const canShorten = (timer?.remainingSec ?? 0) >= ADJUST_STEP_SEC + MIN_TIMER_SEC;

  return (
    <BottomSheet code={TIMER_DETAIL_SHEET} isOpen={isOpen && timer !== null} onDismiss={onDismiss}>
      {timer && (
        <View style={styles.content} testID="timer-detail">
          <View style={styles.hero}>
            <ProcessAnimation
              process={timer.process}
              state={isRinging ? 'attention' : 'running'}
              size={theme.metrics.stepIconGlyph}
              ink={timer.ink}
            />
            <StyledText variant="timerLg">
              {isRinging
                ? t('cooking.detail.overdue', { time: formatOverdue(timer.overdueSec) })
                : formatClock(timer.remainingSec)}
            </StyledText>
            <StyledText variant="noteLg" ink={timer.ink}>
              {timer.label}
            </StyledText>
            {dishTitle && (
              <StyledText variant="meta" ink={timer.ink}>
                {dishTitle}
              </StyledText>
            )}
          </View>
          {stepText.length > 0 && <StyledText variant="body">{stepText}</StyledText>}
          {ingredientLabels.length > 0 && (
            <View style={styles.chips}>
              {ingredientLabels.map(label => (
                <Chip key={label} variant="dashed" label={label} />
              ))}
            </View>
          )}
          {notes.map(note => (
            <StyledText key={note} variant="note" accent>
              {t('cooking.detail.noteLabel', { text: note })}
            </StyledText>
          ))}
          {isRinging ? (
            <View style={styles.actions}>
              <Button
                label={t('cooking.detail.done')}
                ink={timer.ink}
                onPress={onAcknowledge}
                testID="detail-done"
              />
              <Button
                label={t('cooking.detail.extend')}
                variant="secondary"
                onPress={onExtend}
                testID="detail-extend"
              />
            </View>
          ) : (
            <View style={styles.actions}>
              <View style={styles.adjust}>
                <View style={styles.adjustButton}>
                  <Button
                    label={t('cooking.detail.minus')}
                    variant="secondary"
                    size="md"
                    onPress={onMinus}
                    isDisabled={!canShorten}
                    testID="detail-minus"
                  />
                </View>
                <View style={styles.adjustButton}>
                  <Button
                    label={t('cooking.detail.plus')}
                    variant="secondary"
                    size="md"
                    onPress={onPlus}
                    testID="detail-plus"
                  />
                </View>
              </View>
              <Button
                label={t('cooking.detail.finishEarly')}
                ink={timer.ink}
                onPress={onFinishEarly}
                testID="detail-finish-early"
              />
              {onGoToStep && (
                <Button
                  label={t('cooking.detail.goToStep')}
                  variant="secondary"
                  onPress={onGoToStep}
                  testID="detail-go-to-step"
                />
              )}
              <Button
                label={t('cooking.detail.cancel')}
                variant="ghost"
                onPress={onCancel}
                testID="detail-cancel"
              />
            </View>
          )}
        </View>
      )}
    </BottomSheet>
  );
};
