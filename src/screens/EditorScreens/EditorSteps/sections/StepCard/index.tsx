import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { DRAFT_LIMITS } from '~/domain/recipe/draft';
import { Button } from '~/shared/ui/components/Button';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Toggle } from '~/shared/ui/components/Toggle';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { StepCardProps } from './types';

// E4 · one step card: the short and full text, the photo, and what the cooking mode needs — where,
// how long, what the timer says, whether to stay close, reminders, ingredients and what comes
// before it.
export const StepCard = ({
  step,
  index,
  handle,
  placeLabel,
  placeIcon,
  durationText,
  ringText,
  reminderText,
  ingredientsText,
  dependenciesText,
  isFocused,
  titleError,
  cardRef,
  onChangeTitle,
  onChangeText,
  onChangeTimerLabel,
  onPhotoPress,
  onPlacePress,
  onDurationPress,
  onRingPress,
  onToggleAttention,
  onRemindersPress,
  onIngredientsPress,
  onDependenciesPress,
}: StepCardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const hasTimer = step.durationSec !== undefined;

  return (
    <View ref={cardRef} style={styles.card} testID={`step-card-${step.id}`}>
      <View style={styles.top}>
        {handle}
        <View style={styles.number}>
          <StyledText variant="caption" secondary>
            {t('editor.stepsScreen.stepNumber', { index: index + 1 })}
          </StyledText>
        </View>
        <ProcessIcon process={placeIcon} size={theme.metrics.control} />
      </View>
      <TextInputField
        label={t('editor.stepsScreen.title')}
        placeholder={t('editor.stepsScreen.titlePlaceholder')}
        value={step.title}
        onChangeText={onChangeTitle}
        maxLength={DRAFT_LIMITS.stepTitle}
        autoFocus={isFocused}
        error={titleError}
        testID={`step-title-${step.id}`}
      />
      <TextInputField
        label={t('editor.stepsScreen.text')}
        placeholder={t('editor.stepsScreen.textPlaceholder')}
        value={step.text}
        onChangeText={onChangeText}
        maxLength={DRAFT_LIMITS.stepText}
        isMultiline
        testID={`step-text-${step.id}`}
      />
      {step.photo ? (
        <Pressable
          onPress={onPhotoPress}
          accessibilityRole="button"
          accessibilityLabel={t('editor.stepsScreen.photo')}
          testID={`step-photo-${step.id}`}
        >
          <View style={styles.photo}>
            <RecipePhoto
              path={step.photo.file}
              accessibilityLabel={t('editor.stepsScreen.photo')}
            />
          </View>
        </Pressable>
      ) : (
        <Button
          label={t('editor.basics.addPhoto')}
          icon="camera"
          variant="ghost"
          size="md"
          onPress={onPhotoPress}
          testID={`step-add-photo-${step.id}`}
        />
      )}
      <View style={styles.settings}>
        <ListItem
          title={t('editor.stepsScreen.place')}
          subtitle={placeLabel}
          onPress={onPlacePress}
          testID={`step-place-${step.id}`}
        />
        <ListItem
          title={t('editor.stepsScreen.duration')}
          subtitle={durationText}
          icon="timer"
          onPress={onDurationPress}
          hasDivider
          testID={`step-duration-${step.id}`}
        />
        {hasTimer && (
          <>
            <View style={styles.labelField}>
              <TextInputField
                label={t('editor.stepsScreen.timerLabel')}
                placeholder={t('editor.stepsScreen.timerLabelPlaceholder')}
                value={step.timerLabel ?? ''}
                onChangeText={onChangeTimerLabel}
                maxLength={DRAFT_LIMITS.stepTitle}
                testID={`step-timer-label-${step.id}`}
              />
            </View>
            <ListItem
              title={t('editor.stepsScreen.ring')}
              subtitle={ringText}
              icon="bell"
              onPress={onRingPress}
              hasDivider
              testID={`step-ring-${step.id}`}
            />
          </>
        )}
        <ListItem
          title={t('editor.stepsScreen.attention')}
          hasDivider
          trailing={
            <Toggle
              isOn={step.attention === 'active'}
              onToggle={onToggleAttention}
              accessibilityLabel={t('editor.stepsScreen.attention')}
              testID={`step-attention-${step.id}`}
            />
          }
        />
        <ListItem
          title={t('editor.stepsScreen.reminders')}
          subtitle={reminderText}
          onPress={onRemindersPress}
          hasDivider
          testID={`step-reminders-${step.id}`}
        />
        <ListItem
          title={t('editor.stepsScreen.ingredients')}
          subtitle={ingredientsText}
          onPress={onIngredientsPress}
          hasDivider
          testID={`step-ingredients-${step.id}`}
        />
        <ListItem
          title={t('editor.stepsScreen.after')}
          subtitle={dependenciesText}
          onPress={onDependenciesPress}
          hasDivider
          testID={`step-after-${step.id}`}
        />
      </View>
    </View>
  );
};
