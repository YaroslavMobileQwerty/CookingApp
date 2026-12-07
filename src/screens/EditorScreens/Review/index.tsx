import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import type { UncertainField } from '~/domain/ai/parallelize';
import { processGroup } from '~/domain/cooking/process';
import { recipePlanView } from '~/domain/cooking/view';
import {
  canSaveReview,
  confirmAllReviewMarks,
  confirmReviewMark,
  draftToRecipe,
  reviewKey,
  revertParallel,
  setStepDuration,
  unconfirmedMarks,
} from '~/domain/recipe/draft';
import type { Step } from '~/domain/recipe/types';
import { LOCAL_AUTHOR_ID, usePublishDraft } from '~/shared/api/mutations/publishDraft';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useDraft } from '~/shared/hooks/useDraft';
import { track } from '~/shared/services/analytics';
import { discardDraft } from '~/shared/services/book';
import { Button } from '~/shared/ui/components/Button';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';
import { RecipePlanTimeline } from '~/widgets/RecipePlanTimeline';

import { ReviewStepRow } from './sections/ReviewStepRow';
import type { ReviewValue } from './sections/ReviewStepRow/types';
import { ConfirmFieldSheet } from './sheets/ConfirmFieldSheet';
import { DiscardSheet } from './sheets/DiscardSheet';
import styles from './styles';

const SECONDS_IN_MINUTE = 60;
const REVIEW_FIELDS: readonly UncertainField[] = [
  'duration',
  'track',
  'attention',
  'dependsOn',
  'process',
];

type ReviewView = 'list' | 'timeline';

// E7 · Перевірка плану (docs/06-interactions/E-create.md): the plan with the planner's unsure
// values highlighted. Opened today after «Розкласти паралельно» (E4); import (E5) and generation
// (E6) arrive later and land here too. After E4, «Редагувати» and «×» go back to the editor.
export const ReviewScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { draftId } = useLocalSearchParams<{ draftId: string }>();
  const { draft, update } = useDraft(draftId);
  const publish = usePublishDraft();
  const { guardBook } = useLimitGates();
  const [view, setView] = useState<ReviewView>('list');
  const [checking, setChecking] = useState<{ stepId: string; field: UncertainField } | null>(null);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const planView = useMemo(
    () => (draft ? recipePlanView(draftToRecipe(draft, LOCAL_AUTHOR_ID)) : null),
    [draft],
  );

  if (!draft || !planView)
    return (
      <Screen hasTopInset testID="screen-E7">
        {null}
      </Screen>
    );

  const review = draft.review ?? { source: 'parallelize', marks: [], confirmed: [], changed: 0 };
  const source = review.source;
  const open = unconfirmedMarks(review);
  const isOpen = (stepId: string, field: UncertainField) =>
    open.some(mark => mark.stepId === stepId && mark.field === field);

  const valueText = (step: Step, field: UncertainField): string => {
    switch (field) {
      case 'duration':
        return step.durationSec
          ? format.duration(step.durationSec)
          : t('editor.stepsScreen.noTimer');
      case 'track':
        return draft.tracks.find(track => track.id === step.trackId)?.label ?? '';
      case 'attention':
        return step.attention === 'active' ? t('editor.review.active') : t('editor.review.passive');
      case 'dependsOn':
        return step.dependsOn.length > 0
          ? t('editor.review.after', {
              steps: step.dependsOn
                .map(id => draft.steps.findIndex(item => item.id === id) + 1)
                .filter(index => index > 0)
                .join(', '),
            })
          : t('editor.review.atOnce');
      case 'process':
        return t(`settings.cooking.processes.${processGroup(step.process)}`);
    }
  };

  const values = (step: Step): ReviewValue[] =>
    REVIEW_FIELDS.filter(field => field !== 'process' || isOpen(step.id, field)).map(field => ({
      field,
      text: valueText(step, field),
      isHighlighted: isOpen(step.id, field),
    }));

  const checkingStep = draft.steps.find(step => step.id === checking?.stepId);
  const checkingMark = review.marks.find(
    mark => checking && reviewKey(mark) === reviewKey(checking),
  );

  const confirmField = (minutes: number | undefined) => {
    if (!checking || !checkingStep) return;
    const durationSec = minutes === undefined ? undefined : minutes * SECONDS_IN_MINUTE;
    const isChanged = durationSec !== undefined && durationSec !== checkingStep.durationSec;
    update(current => {
      const next = isChanged ? setStepDuration(current, checking.stepId, durationSec) : current;
      return confirmReviewMark(next, checking, isChanged);
    });
    track('review_field_confirmed', { field: checking.field, changed: isChanged });
    setChecking(null);
  };

  const confirmAll = () => {
    track('review_all_confirmed', { count: open.length });
    update(confirmAllReviewMarks);
  };

  const leave = () => {
    if (source === 'parallelize') router.back();
    else router.dismiss();
  };

  // A recipe past the book's limit opens J1; it is saved after a purchase.
  const handleSave = () => guardBook(() => void saveNow());

  const saveNow = async () => {
    const recipe = await publish.mutateAsync(draft);
    track('review_saved', {
      source,
      uncertain_count: review.marks.length,
      changed_count: review.changed,
    });
    router.dismissAll();
    router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
  };

  const handleEdit = () => {
    track('review_edit_tapped', { source });
    if (source === 'parallelize') {
      router.back();
      return;
    }
    update(current => ({ ...current, step: 'basics' }));
    router.replace({ pathname: '/editor/[id]/basics', params: { id: draft.id } });
  };

  // E7 «Згенерувати ще раз»: back to E6 with the same request; this answer is dropped, so it does
  // not stay behind as a draft (assumption, docs/06-interactions/E-create.md).
  const handleRegenerate = () => {
    track('review_regenerate_tapped');
    router.replace({ pathname: '/generate', params: { from: 'review' } });
    discardDraft(draft.id);
  };

  const handleDiscard = () => {
    track('review_discarded', { source });
    setIsDiscarding(false);
    if (source === 'parallelize') {
      update(({ review: _review, ...current }) => revertParallel(current));
      leave();
      return;
    }
    leave();
    discardDraft(draft.id);
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-E7">
      <View style={styles.header}>
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.review.title')}
        </StyledText>
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          onPress={() => setIsDiscarding(true)}
          testID="review-close"
        />
      </View>
      <View style={styles.controls}>
        <SegmentedControl
          options={[
            { value: 'list', label: t('editor.stepsScreen.viewList') },
            { value: 'timeline', label: t('editor.review.viewTracks') },
          ]}
          selectedValue={view}
          onChange={next => {
            setView(next);
            track('review_view_changed', { view: next });
          }}
          testID="review-view"
        />
        {open.length > 0 && (
          <Button
            label={t('editor.review.confirmAll', { count: open.length })}
            variant="secondary"
            size="md"
            onPress={confirmAll}
            testID="review-confirm-all"
          />
        )}
      </View>
      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {view === 'list' ? (
          draft.steps.map((step, index) => (
            <ReviewStepRow
              key={step.id}
              index={index}
              title={step.title}
              values={values(step)}
              onValuePress={field => setChecking({ stepId: step.id, field })}
              testID={`review-step-${step.id}`}
            />
          ))
        ) : (
          <RecipePlanTimeline
            rows={planView.rows}
            totalSec={planView.totalSec}
            testID="review-timeline"
          />
        )}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={t('editor.review.save')}
          onPress={handleSave}
          isDisabled={!canSaveReview(review)}
          isLoading={publish.isPending}
          testID="review-save"
        />
        <Button
          label={t('editor.review.edit')}
          variant="ghost"
          onPress={handleEdit}
          testID="review-edit"
        />
        {source === 'ai' && (
          <Button
            label={t('editor.review.regenerate')}
            variant="ghost"
            onPress={handleRegenerate}
            testID="review-regenerate"
          />
        )}
      </View>
      <ConfirmFieldSheet
        isOpen={checking !== null}
        valueText={checkingStep && checking ? valueText(checkingStep, checking.field) : ''}
        note={checkingMark?.note}
        minutes={
          checking?.field === 'duration' && checkingStep?.durationSec
            ? Math.round(checkingStep.durationSec / SECONDS_IN_MINUTE)
            : undefined
        }
        onConfirm={confirmField}
        onDismiss={() => setChecking(null)}
      />
      <DiscardSheet
        isOpen={isDiscarding}
        onDiscard={handleDiscard}
        onDismiss={() => setIsDiscarding(false)}
      />
    </Screen>
  );
};
