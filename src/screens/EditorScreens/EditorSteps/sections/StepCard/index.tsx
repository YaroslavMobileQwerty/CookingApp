import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { DRAFT_LIMITS } from '~/domain/recipe/draft';
import { Chip } from '~/shared/ui/components/Chip';
import { CHIP_ICON_SIZE } from '~/shared/ui/components/Chip/styles';
import { StepNumber } from '~/shared/ui/components/StepNumber';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Toggle } from '~/shared/ui/components/Toggle';
import { Icon } from '~/shared/ui/icons/Icon';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles, { TIMER_CHEVRON_SIZE } from './styles';
import type { StepCardProps } from './types';

// E4 · one step. Folded: a row with its number, title and «where · how long». Open: the short and
// full text, then «Фото», «Де», «Тривалість» as chips, and the timer's words and whether the next
// step waits for it. Whether to stay close and what comes before follow from the timers
// (`relinkSteps` in domain/recipe/draft).
export const StepCard = ({
  step,
  index,
  handle,
  isOpen,
  placeLabel,
  placeProcess,
  summary,
  durationText,
  ringText,
  canWait,
  isWaiting,
  isFocused,
  titleError,
  cardRef,
  onOpen,
  onChangeTitle,
  onChangeText,
  onChangeTimerLabel,
  onPhotoPress,
  onPlacePress,
  onDurationPress,
  onRingPress,
  onToggleWaiting,
}: StepCardProps) => {
  const { t } = useTranslation();
  const number = String(index + 1);
  const fallbackTitle = t('editor.stepsScreen.stepNumber', { index: index + 1 });

  if (!isOpen) {
    return (
      <View ref={cardRef} style={styles.folded} testID={`step-card-${step.id}`}>
        {handle}
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`${step.title || fallbackTitle}, ${summary}`}
          accessibilityHint={titleError}
          style={styles.foldedButton}
          testID={`step-open-${step.id}`}
        >
          <StepNumber value={number} />
          <View style={styles.foldedText}>
            <StyledText
              variant="body"
              semibold={Boolean(step.title)}
              secondary={!step.title}
              danger={Boolean(titleError)}
              numberOfLines={1}
            >
              {step.title || fallbackTitle}
            </StyledText>
            <StyledText variant="meta" secondary numberOfLines={1}>
              {summary}
            </StyledText>
          </View>
          <Icon name="chevdown" intent="secondary" />
        </Pressable>
      </View>
    );
  }

  const hasTimer = durationText !== undefined;

  return (
    <View ref={cardRef} style={styles.card} testID={`step-card-${step.id}`}>
      <View style={styles.top}>
        {handle}
        <StepNumber value={number} isActive />
        <View style={styles.title}>
          <TextInputField
            placeholder={t('editor.stepsScreen.titlePlaceholder')}
            accessibilityLabel={t('editor.stepsScreen.title')}
            value={step.title}
            onChangeText={onChangeTitle}
            maxLength={DRAFT_LIMITS.stepTitle}
            autoFocus={isFocused}
            error={titleError}
            isCompact
            testID={`step-title-${step.id}`}
          />
        </View>
      </View>
      <TextInputField
        placeholder={t('editor.stepsScreen.textPlaceholder')}
        accessibilityLabel={t('editor.stepsScreen.text')}
        value={step.text}
        onChangeText={onChangeText}
        maxLength={DRAFT_LIMITS.stepText}
        isMultiline
        isCompact
        testID={`step-text-${step.id}`}
      />
      {step.photo && (
        <Pressable
          onPress={onPhotoPress}
          accessibilityRole="button"
          accessibilityLabel={t('editor.stepsScreen.photo')}
          style={styles.photo}
          testID={`step-photo-${step.id}`}
        >
          <RecipePhoto path={step.photo.file} accessibilityLabel={t('editor.stepsScreen.photo')} />
        </Pressable>
      )}
      <View style={styles.chips}>
        {!step.photo && (
          <Chip
            label={t('editor.stepsScreen.photoChip')}
            icon="camera"
            isSelected={false}
            isAction
            accessibilityLabel={t('editor.basics.addPhoto')}
            onPress={onPhotoPress}
            testID={`step-add-photo-${step.id}`}
          />
        )}
        <Chip
          label={placeLabel}
          leading={<ProcessIcon process={placeProcess} size={CHIP_ICON_SIZE} />}
          tone="outline"
          isSelected
          isAction
          accessibilityLabel={`${t('editor.stepsScreen.place')}: ${placeLabel}`}
          onPress={onPlacePress}
          testID={`step-place-${step.id}`}
        />
        <Chip
          label={durationText ?? t('editor.stepsScreen.duration')}
          icon="timer"
          tone="outline"
          isSelected={hasTimer}
          isAction
          accessibilityLabel={`${t('editor.stepsScreen.duration')}: ${
            durationText ?? t('editor.stepsScreen.noTimer')
          }`}
          onPress={onDurationPress}
          testID={`step-duration-${step.id}`}
        />
      </View>
      {hasTimer && (
        <View style={styles.timer}>
          <TextInputField
            label={t('editor.stepsScreen.timerLabel')}
            placeholder={t('editor.stepsScreen.timerLabelPlaceholder')}
            value={step.timerLabel ?? ''}
            onChangeText={onChangeTimerLabel}
            maxLength={DRAFT_LIMITS.stepTitle}
            isInline
            testID={`step-timer-label-${step.id}`}
          />
          <Pressable
            onPress={onRingPress}
            accessibilityRole="button"
            accessibilityLabel={`${t('editor.stepsScreen.ring')}: ${ringText}`}
            style={[styles.timerRow, styles.timerRowRuled]}
            testID={`step-ring-${step.id}`}
          >
            <View style={styles.timerKey}>
              <StyledText variant="caption" secondary>
                {t('editor.stepsScreen.ring')}
              </StyledText>
            </View>
            <View style={styles.timerValue}>
              <StyledText variant="caption" semibold numberOfLines={1}>
                {ringText}
              </StyledText>
            </View>
            <Icon name="chev" size={TIMER_CHEVRON_SIZE} intent="secondary" />
          </Pressable>
          {canWait && (
            <View style={[styles.timerRow, styles.timerRowRuled]}>
              <View style={styles.timerKey}>
                <StyledText variant="caption" secondary>
                  {t('editor.stepsScreen.waitsForTimer')}
                </StyledText>
              </View>
              <Toggle
                isOn={isWaiting}
                onToggle={onToggleWaiting}
                accessibilityLabel={t('editor.stepsScreen.waitsForTimer')}
                testID={`step-waits-${step.id}`}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
};
