import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { StepNumber } from '~/shared/ui/components/StepNumber';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Button } from '~/shared/ui/components/Button';
import { Tag } from '~/shared/ui/components/Tag';

import styles from './styles';
import type { RecipeStepsProps } from './types';

// D1 · «Як готуємо»: one line per step; a tap shows the step's full text, one row at a time.
// The timer mark is not pressable.
export const RecipeSteps = ({
  steps,
  expandedIndex,
  onToggle,
  struck = [],
  originalToggle,
}: RecipeStepsProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <View style={styles.headTitle}>
          <StyledText variant="titleSm" accent accessibilityRole="header">
            {t('recipe.steps')}
          </StyledText>
        </View>
        {originalToggle && (
          <Button
            label={originalToggle.label}
            variant="ghost"
            size="md"
            onPress={originalToggle.onPress}
            testID="recipe-original-toggle"
          />
        )}
      </View>
      {steps.map((step, index) => {
        const isExpanded = expandedIndex === index;
        return (
          <Pressable
            key={step.id}
            accessibilityRole="button"
            accessibilityLabel={step.timerTag ? `${step.title}, ${step.timerTag}` : step.title}
            accessibilityHint={t('recipe.stepHint')}
            accessibilityState={{ expanded: isExpanded }}
            onPress={() => onToggle(index)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            testID={`recipe-step-${step.id}`}
          >
            <View style={styles.line}>
              <StepNumber value={String(index + 1)} />
              <View style={styles.title}>
                <StyledText
                  variant={step.isHandwritten ? 'note' : 'bodySm'}
                  accent={step.isHandwritten}
                  numberOfLines={isExpanded ? undefined : 1}
                  testID={step.isHandwritten ? `recipe-step-handwritten-${step.id}` : undefined}
                >
                  {step.title}
                </StyledText>
              </View>
              {step.timerTag && <Tag label={step.timerTag} />}
            </View>
            {step.original && (
              <View style={styles.text}>
                <StyledText
                  variant="bodySm"
                  secondary
                  isStruckThrough
                  testID={`recipe-step-original-${step.id}`}
                >
                  {step.original}
                </StyledText>
              </View>
            )}
            {step.note && (
              <View style={styles.text}>
                <StyledText variant="note" accent testID={`recipe-step-note-${step.id}`}>
                  {step.note}
                </StyledText>
              </View>
            )}
            {isExpanded && (
              <View style={styles.text}>
                <StyledText variant="bodySm" secondary testID={`recipe-step-text-${step.id}`}>
                  {step.text}
                </StyledText>
              </View>
            )}
          </Pressable>
        );
      })}
      {struck.map(step => (
        <View key={step.id} style={styles.text}>
          <StyledText
            variant="bodySm"
            secondary
            isStruckThrough
            testID={`recipe-step-struck-${step.id}`}
          >
            {step.title}
          </StyledText>
        </View>
      ))}
    </View>
  );
};
