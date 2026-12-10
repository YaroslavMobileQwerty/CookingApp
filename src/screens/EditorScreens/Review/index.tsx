import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import type { UncertainField } from '~/domain/ai/parallelize';
import { processGroup } from '~/domain/cooking/process';
import { recipePlanView } from '~/domain/cooking/view';
import {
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
import { DottedRow } from '~/shared/ui/components/DottedRow';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';
import { RecipePlanTimeline } from '~/widgets/RecipePlanTimeline';

import { ReviewStepRow } from './sections/ReviewStepRow';
import { ConfirmFieldSheet } from './sheets/ConfirmFieldSheet';
import { DiscardSheet } from './sheets/DiscardSheet';
import styles from './styles';

const SECONDS_IN_MINUTE = 60;
// The duration stands in the timer's place; these appear under the step while unsure.
const OTHER_FIELDS: readonly UncertainField[] = ['track', 'attention', 'dependsOn', 'process'];

type ReviewView = 'list' | 'timeline';

// E7 · Перевірка плану (docs/06-interactions/E-create.md): the recipe as a page — title,
// «Що треба», «Як готуємо» — with the planner's unsure values in dashed pills. Opened after import (E5), generation (E6) and «Розкласти паралельно» (E4).
// Over the editor (`from=editor`), «Редагувати» and «×» go back to it; otherwise «Редагувати»
// opens the editor on top, so «Назад» there returns here.
export const ReviewScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { draftId, from } = useLocalSearchParams<{ draftId: string; from?: string }>();
  const isOverEditor = from === 'editor';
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

  const duration = (step: Step) =>
    step.durationSec || isOpen(step.id, 'duration')
      ? { text: valueText(step, 'duration'), isHighlighted: isOpen(step.id, 'duration') }
      : undefined;

  const unsure = (step: Step) =>
    OTHER_FIELDS.filter(field => isOpen(step.id, field)).map(field => ({
      field,
      text: valueText(step, field),
    }));

  const meta = [
    planView.totalSec > 0 && format.duration(planView.totalSec),
    t('editor.review.servings', { count: draft.servings }),
    draft.tracks.length > 0 && t('editor.review.tracks', { count: draft.tracks.length }),
  ]
    .filter(Boolean)
    .join(' · ');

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

  const leave = () => {
    if (isOverEditor) router.back();
    else router.dismiss();
  };

  // E7 «Підтвердити»: one tap accepts the values still highlighted and saves. A recipe past the
  // book's limit opens J1; it is saved after a purchase.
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
    if (isOverEditor) {
      router.back();
      return;
    }
    update(current => ({ ...current, step: 'basics' }));
    router.push({ pathname: '/editor/[id]/basics', params: { id: draft.id, from: 'review' } });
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
    if (isOverEditor) {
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
        <StyledText variant="caption" secondary>
          {t(isOverEditor ? 'editor.review.title' : 'editor.review.newRecipe')}
        </StyledText>
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          onPress={() => setIsDiscarding(true)}
          testID="review-close"
        />
      </View>
      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <View style={styles.head}>
          {draft.title.length > 0 && (
            <StyledText variant="heading" accent accessibilityRole="header" testID="review-title">
              {draft.title}
            </StyledText>
          )}
          <StyledText variant="meta" secondary testID="review-meta">
            {meta}
          </StyledText>
        </View>
        {draft.ingredients.length > 0 && (
          <View>
            <View style={styles.sectionHead}>
              <StyledText variant="titleSm" accessibilityRole="header">
                {t('recipe.ingredients')}
              </StyledText>
            </View>
            {draft.ingredients.map(item => (
              <DottedRow
                key={item.id}
                name={item.name}
                quantity={format.quantity(item)}
                testID={`review-ingredient-${item.id}`}
              />
            ))}
          </View>
        )}
        <View>
          <View style={styles.sectionHead}>
            <StyledText variant="titleSm" accessibilityRole="header">
              {t('recipe.steps')}
            </StyledText>
            <View style={styles.view}>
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
                tone="accent"
                testID="review-view"
              />
            </View>
          </View>
          {view === 'list' ? (
            draft.steps.map((step, index) => (
              <ReviewStepRow
                key={step.id}
                number={String(index + 1)}
                title={step.title}
                track={isOpen(step.id, 'track') ? undefined : valueText(step, 'track') || undefined}
                duration={duration(step)}
                unsure={unsure(step)}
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
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {open.length > 0 && (
          <StyledText variant="caption" secondary isCentered testID="review-unsure">
            {t('editor.review.unsure', { count: open.length })}
          </StyledText>
        )}
        <Button
          label={t('editor.review.save')}
          onPress={handleSave}
          isLoading={publish.isPending}
          testID="review-save"
        />
        <View style={styles.links}>
          <Button
            label={t('editor.review.edit')}
            variant="ghost"
            size="md"
            onPress={handleEdit}
            testID="review-edit"
          />
          {source === 'ai' && (
            <Button
              label={t('editor.review.regenerate')}
              variant="ghost"
              size="md"
              onPress={handleRegenerate}
              testID="review-regenerate"
            />
          )}
        </View>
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
