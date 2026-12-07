import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { processGroup } from '~/domain/cooking/process';
import type { StepView } from '~/domain/cooking/view';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePlanTimeline } from '~/widgets/RecipePlanTimeline';

import styles from './styles';
import type { CookingPlanSheetProps, PlanView } from './types';

export const COOKING_PLAN_SHEET = 'sheet_cooking_plan';

const VIEWS: readonly PlanView[] = ['list', 'timeline'];

// F5 · Усі кроки: the whole queue with states, or the timeline by cookware. A tap goes to the
// step; a swipe left marks a step done, skips it, or brings it back.
export const CookingPlanSheet = ({
  isOpen,
  steps,
  isMultiDish,
  forecast,
  timelineRows,
  timelineTotalSec,
  view,
  onViewChange,
  onStepPress,
  onMarkDone,
  onSkip,
  onUndo,
  onDismiss,
}: CookingPlanSheetProps) => {
  const { t } = useTranslation();

  const actionsFor = (step: StepView) =>
    step.status === 'todo'
      ? [
          {
            name: 'markDone',
            label: t('cooking.plan.markDone'),
            run: () => onMarkDone(step),
            isAccent: true,
          },
          { name: 'skip', label: t('cooking.plan.skip'), run: () => onSkip(step), isAccent: false },
        ]
      : step.status === 'done' || step.status === 'skipped'
        ? [
            {
              name: 'undo',
              label: t('cooking.plan.undo'),
              run: () => onUndo(step),
              isAccent: false,
            },
          ]
        : [];

  const renderRow = (step: StepView) => {
    const actions = actionsFor(step);
    const label = `${step.index + 1}. ${step.step.title}, ${t(`cooking.plan.status.${step.status}`)}`;
    return (
      <ReanimatedSwipeable
        key={step.step.id}
        enabled={actions.length > 0}
        renderRightActions={() => (
          <View style={styles.actions}>
            {actions.map(action => (
              <Pressable
                key={action.name}
                accessibilityRole="button"
                onPress={action.run}
                style={[styles.action, action.isAccent && styles.actionAccent]}
                testID={`plan-${action.name}-${step.step.id}`}
              >
                <StyledText variant="buttonSm" onInverse>
                  {action.label}
                </StyledText>
              </Pressable>
            ))}
          </View>
        )}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityActions={actions.map(action => ({ name: action.name, label: action.label }))}
          onAccessibilityAction={event =>
            actions.find(action => action.name === event.nativeEvent.actionName)?.run()
          }
          onPress={() => onStepPress(step)}
          style={styles.row}
          testID={`plan-row-${step.step.id}`}
        >
          <View style={styles.stripe(step.ink)} />
          <StyledText variant="caption" secondary>
            {step.index + 1}
          </StyledText>
          <ProcessIcon process={processGroup(step.step.process)} ink={step.ink} />
          <View style={styles.text}>
            <StyledText
              variant="body"
              numberOfLines={1}
              isStruckThrough={step.status === 'skipped'}
            >
              {step.step.title}
            </StyledText>
            {isMultiDish && (
              <StyledText variant="micro" ink={step.ink} numberOfLines={1}>
                {step.recipe.title}
              </StyledText>
            )}
          </View>
          <StyledText
            variant="meta"
            success={step.status === 'done'}
            accent={step.status === 'running' || step.status === 'ringing'}
            secondary={step.status === 'todo' || step.status === 'skipped'}
          >
            {t(`cooking.plan.status.${step.status}`)}
          </StyledText>
        </Pressable>
      </ReanimatedSwipeable>
    );
  };

  return (
    <BottomSheet code={COOKING_PLAN_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="cooking-plan-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('cooking.plan.title')}
        </StyledText>
        <StyledText variant="caption" secondary>
          {forecast}
        </StyledText>
        <SegmentedControl
          options={VIEWS.map(value => ({ value, label: t(`cooking.plan.${value}`) }))}
          selectedValue={view}
          onChange={onViewChange}
          testID="plan-view"
        />
        <ScrollView>
          {view === 'list' ? (
            steps.map(renderRow)
          ) : (
            <RecipePlanTimeline
              rows={timelineRows}
              totalSec={timelineTotalSec}
              testID="plan-timeline"
            />
          )}
        </ScrollView>
      </View>
    </BottomSheet>
  );
};
