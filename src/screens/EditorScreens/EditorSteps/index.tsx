import { useLocalSearchParams, useRouter } from 'expo-router';
import { settleDoubts } from '~/domain/ai/parallelize';
import { type ComponentRef, createRef, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { processGroup } from '~/domain/cooking/process';
import { recipePlanView } from '~/domain/cooking/view';
import {
  addStep,
  applyParallel,
  draftToRecipe,
  publishIssues,
  PLACE_PROCESS,
  type PublishIssue,
  removeDraftStep,
  reorderSteps,
  revertParallel,
  type RingPreset,
  setLinkedStepDuration,
  setStepPlace,
  setWaitsForTimer,
  type StepPlace,
  stepPlace,
  updateStep,
  waitsForTimer,
  isDraftBlank,
} from '~/domain/recipe/draft';
import type { Step } from '~/domain/recipe/types';
import { AiError } from '~/shared/api/ai';
import { LOCAL_AUTHOR_ID, usePublishDraft } from '~/shared/api/mutations/publishDraft';
import { useParallelizeRecipe } from '~/shared/api/mutations/parallelizeRecipe';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useDraft } from '~/shared/hooks/useDraft';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { track } from '~/shared/services/analytics';
import { discardDraft } from '~/shared/services/book';
import { newLocalId } from '~/shared/services/ids';
import { mediaSource, type PhotoSource, pickPhoto } from '~/shared/services/photo';
import { useAuthStore } from '~/shared/store/auth';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import type { FormScrollHandle, RevealTarget } from '~/shared/ui/components/FormScroll/types';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';
import { EditorCloseSheet } from '~/widgets/EditorCloseSheet';
import type { EditorCloseChoice } from '~/widgets/EditorCloseSheet/types';
import { EditorHeader } from '~/widgets/EditorHeader';
import { PhotoPickSheet } from '~/widgets/PhotoPickSheet';
import { RecipePlanTimeline } from '~/widgets/RecipePlanTimeline';
import { SortableList } from '~/widgets/SortableList';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';

import { StepCard } from './sections/StepCard';
import { DurationSheet } from './sheets/DurationSheet';
import { PlaceSheet } from './sheets/PlaceSheet';
import { RingLabelSheet } from './sheets/RingLabelSheet';
import styles from './styles';

const STEP = 'steps';
// E4 is the third editor screen.
const SCREENS_TO_LEAVE = 3;
const SECONDS_IN_MINUTE = 60;
// «Розкласти паралельно» is on with at least two steps.
const MIN_STEPS_TO_PARALLELIZE = 2;
const DEFAULT_PLACE: StepPlace = 'other';

type StepsView = 'list' | 'timeline';
type StepSheet = 'photo' | 'place' | 'duration' | 'ring';

const minutes = (sec: number) => Math.round(sec / SECONDS_IN_MINUTE);

// E4 · Редактор: кроки й доріжки (docs/06-interactions/E-create.md). Dragging a step to another
// lane on the timeline is not here yet: «Де» on the card moves it (docs/owner-questions.md).
export const EditorStepsScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  // Opened by E7 «Редагувати», the editor sits on top of the review: leaving closes both.
  const screensToLeave = SCREENS_TO_LEAVE + (from === 'review' ? 1 : 0);
  const { draft, update } = useDraft(id);
  const showToast = useToastStore(state => state.show);
  const parallelize = useParallelizeRecipe();
  const { openPaywall, requireSubscription, guardBook } = useLimitGates();
  const publish = usePublishDraft();
  const scrollRef = useRef<FormScrollHandle>(null);
  const topRef = useRef<ComponentRef<typeof View>>(null);
  const addRef = useRef<ComponentRef<typeof View>>(null);
  const cardRefs = useRef(new Map<string, RevealTarget>());
  const [view, setView] = useState<StepsView>('list');
  const [focusId, setFocusId] = useState<string | null>(null);
  // The step open for editing; the first one until another is tapped.
  const [openId, setOpenId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ kind: StepSheet; stepId: string } | null>(null);
  const [issues, setIssues] = useState<PublishIssue[]>([]);
  const [isClosing, setIsClosing] = useState(false);

  // Labels and calls are written in the recipe's language, which may differ from the interface.
  const recipeT = useMemo(
    () => i18n.getFixedT(draft?.locale ?? i18n.language),
    [i18n, draft?.locale],
  );
  const planView = useMemo(
    () => (draft ? recipePlanView(draftToRecipe(draft, LOCAL_AUTHOR_ID)) : null),
    [draft],
  );

  if (!draft || !planView)
    return (
      <Screen hasTopInset testID="screen-E4">
        {null}
      </Screen>
    );

  const placeLabel = (place: StepPlace) => recipeT(`editor.places.${place}`);
  const ringPresetLabel = (preset: RingPreset) => recipeT(`editor.ring.${preset}`);
  const target = draft.steps.find(step => step.id === sheet?.stepId);
  const isPublic = draft.visibility === 'public';

  const cardRef = (stepId: string): RevealTarget => {
    const existing = cardRefs.current.get(stepId);
    if (existing) return existing;
    const ref: RevealTarget = createRef<ComponentRef<typeof View>>();
    cardRefs.current.set(stepId, ref);
    return ref;
  };

  const changeStep = (stepId: string, change: (step: Step) => Step) =>
    update(current => updateStep(current, stepId, change));

  const handleAddStep = () => {
    const stepId = newLocalId('step');
    update(current =>
      addStep(current, { id: stepId, place: DEFAULT_PLACE, placeLabel: placeLabel(DEFAULT_PLACE) }),
    );
    setFocusId(stepId);
    setOpenId(stepId);
    setIssues(current => current.filter(issue => issue !== 'stepsMissing'));
    track('editor_step_added');
  };

  const handleRemove = (step: Step) => {
    const before = { steps: draft.steps, tracks: draft.tracks };
    update(current => removeDraftStep(current, step.id));
    track('editor_step_removed');
    showToast(t('editor.removed'), {
      label: t('editor.undo'),
      onPress: () => update(current => ({ ...current, ...before })),
    });
  };

  const closeSheet = () => setSheet(null);

  const pickStepPhoto = async (source: PhotoSource) => {
    const stepId = sheet?.stepId;
    closeSheet();
    if (!stepId) return;
    const photo = await pickPhoto(source, { isCropped: true, isForSync: true });
    if (!photo) return;
    changeStep(stepId, step => ({ ...step, photo: { file: photo.uri } }));
    track('editor_step_photo_added', { media_source: mediaSource(source) });
  };

  const removeStepPhoto = () => {
    if (target) changeStep(target.id, ({ photo: _photo, ...step }) => step);
    closeSheet();
    track('editor_step_photo_removed');
  };

  const selectPlace = (place: StepPlace) => {
    if (target) update(current => setStepPlace(current, target.id, place, placeLabel(place)));
    closeSheet();
    track('editor_step_place_set', { place });
  };

  const selectDuration = (durationSec: number | undefined) => {
    if (target) update(current => setLinkedStepDuration(current, target.id, durationSec));
    closeSheet();
    track('editor_step_duration_set', { duration_sec: durationSec ?? 0 });
  };

  const runParallelize = async () => {
    try {
      const authorId = useAuthStore.getState().user?.id ?? LOCAL_AUTHOR_ID;
      const reply = await parallelize.mutateAsync({
        kind: 'recipe',
        recipe: draftToRecipe(draft, authorId),
      });
      // A doubt about time only on a step that runs by itself, with its time already set.
      const { recipe: proposal, uncertain } = settleDoubts(reply.result);
      const proposed = recipePlanView(proposal);
      update(current => {
        const next = applyParallel(current, { tracks: proposal.tracks, steps: proposal.steps });
        return uncertain.length > 0
          ? {
              ...next,
              review: {
                source: 'parallelize',
                marks: uncertain,
                confirmed: [],
                changed: 0,
              },
            }
          : next;
      });
      track('editor_parallelize_succeeded', {
        tracks_count: proposal.tracks.length,
        sequential_min: minutes(proposed.sequentialSec),
        parallel_min: minutes(proposed.totalSec),
      });
      setView('timeline');
      if (uncertain.length > 0)
        router.push({
          pathname: '/review/[draftId]',
          params: { draftId: draft.id, from: 'editor' },
        });
    } catch (error) {
      const reason = error instanceof AiError ? error.code : 'unavailable';
      if (reason === 'subscription_required') {
        openPaywall('ai_feature', () => void runParallelize());
        return;
      }
      if (reason === 'limit_reached') {
        track('ai_limit_reached');
        showToast(t('ai.limitReached'));
        return;
      }
      track('editor_parallelize_failed', { reason });
      showToast(t('editor.stepsScreen.parallelFailed'));
    }
  };

  // J1 · AI-функція: without a subscription the tap opens the paywall.
  const handleParallelize = () => {
    track('editor_parallelize_tapped', { steps_count: draft.steps.length });
    requireSubscription('ai_feature', () => void runParallelize());
  };

  const handleRevert = () => {
    update(({ review: _review, ...current }) => revertParallel(current));
    track('editor_parallelize_reverted');
  };

  const handlePublish = () => {
    const found = publishIssues(draft);
    setIssues(found);
    const first = found[0];
    if (first) {
      const firstUntitled = draft.steps.find(step => step.title.trim().length === 0);
      const scrollTarget =
        first === 'titleMissing'
          ? topRef
          : first === 'stepsMissing'
            ? addRef
            : firstUntitled
              ? cardRef(firstUntitled.id)
              : topRef;
      setView('list');
      if (first === 'stepTitleMissing' && firstUntitled) setOpenId(firstUntitled.id);
      requestAnimationFrame(() => scrollRef.current?.scrollToTarget(scrollTarget));
      return;
    }
    // A recipe past the book's limit opens J1; it is published after a purchase.
    guardBook(() => void publishNow());
  };

  const publishNow = async () => {
    const recipe = await publish.mutateAsync(draft);
    track('recipe_published', {
      recipe_id: recipe.id,
      visibility: recipe.visibility,
      method:
        recipe.source.type === 'import' ? 'import' : recipe.source.type === 'ai' ? 'ai' : 'manual',
      steps_count: recipe.steps.length,
      timers_count: recipe.steps.filter(step => step.durationSec !== undefined).length,
      tracks_count: recipe.tracks.length,
      ingredients_count: recipe.ingredients.length,
    });
    router.dismiss(screensToLeave);
    router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
  };

  const handleSaveDraft = () => {
    track('editor_closed', { step: STEP, choice: 'save' });
    router.dismiss(screensToLeave);
  };

  const handleClose = (choice: EditorCloseChoice) => {
    track('editor_closed', { step: STEP, choice });
    setIsClosing(false);
    if (choice === 'continue') return;
    router.dismiss(screensToLeave);
    if (choice === 'discard') discardDraft(draft.id);
  };

  const handleBack = () => {
    update(current => ({ ...current, step: 'ingredients' }));
    router.back();
  };

  const openStepId = draft.steps.some(step => step.id === openId)
    ? openId
    : (draft.steps[0]?.id ?? null);

  const durationText = (step: Step) =>
    step.durationSec ? format.duration(step.durationSec) : undefined;

  const stepSummary = (step: Step, place: string) => {
    const duration = durationText(step);
    return duration ? t('editor.stepsScreen.summary', { place, duration }) : place;
  };

  const renderStep = (step: Step, handle: React.ReactNode) => {
    const index = draft.steps.indexOf(step);
    const place = stepPlace(draft.tracks, step);
    return (
      <SwipeToDelete
        onDelete={() => handleRemove(step)}
        deleteLabel={t('editor.remove')}
        testID={`step-${step.id}`}
      >
        <StepCard
          step={step}
          index={index}
          handle={handle}
          isOpen={step.id === openStepId}
          placeLabel={placeLabel(place)}
          placeProcess={processGroup(PLACE_PROCESS[place])}
          summary={stepSummary(step, placeLabel(place))}
          durationText={durationText(step)}
          ringText={step.ringLabel ?? ringPresetLabel('done')}
          canWait={index < draft.steps.length - 1}
          isWaiting={waitsForTimer(draft.steps, step.id)}
          isFocused={focusId === step.id}
          titleError={
            issues.includes('stepTitleMissing') && step.title.trim().length === 0
              ? t('editor.stepsScreen.titleMissing')
              : undefined
          }
          cardRef={cardRef(step.id)}
          onOpen={() => setOpenId(step.id)}
          onChangeTitle={title => changeStep(step.id, current => ({ ...current, title }))}
          onChangeText={text => changeStep(step.id, current => ({ ...current, text }))}
          onChangeTimerLabel={timerLabel =>
            changeStep(step.id, current => ({ ...current, timerLabel }))
          }
          onPhotoPress={() => setSheet({ kind: 'photo', stepId: step.id })}
          onPlacePress={() => setSheet({ kind: 'place', stepId: step.id })}
          onDurationPress={() => setSheet({ kind: 'duration', stepId: step.id })}
          onRingPress={() => setSheet({ kind: 'ring', stepId: step.id })}
          onToggleWaiting={isOn => update(current => setWaitsForTimer(current, step.id, isOn))}
        />
      </SwipeToDelete>
    );
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-E4">
      <EditorHeader step={STEP} onClose={() => setIsClosing(true)} onBack={handleBack} />
      <FormScroll ref={scrollRef} testID="editor-steps">
        <View ref={topRef} style={styles.top}>
          {issues.includes('titleMissing') && (
            <StyledText variant="meta" danger accessibilityRole="alert">
              {t('editor.basics.titleMissing')}
            </StyledText>
          )}
          <SegmentedControl
            options={[
              { value: 'list', label: t('editor.stepsScreen.viewList') },
              { value: 'timeline', label: t('editor.stepsScreen.viewTimeline') },
            ]}
            selectedValue={view}
            tone="accent"
            onChange={next => {
              setView(next);
              track('editor_view_changed', { view: next });
            }}
            testID="steps-view"
          />
        </View>
        {view === 'list' ? (
          <>
            <SortableList
              items={draft.steps}
              keyOf={step => step.id}
              renderItem={renderStep}
              handleLabel={step =>
                t('editor.dragHandle', {
                  name:
                    step.title ||
                    t('editor.stepsScreen.stepNumber', { index: draft.steps.indexOf(step) + 1 }),
                })
              }
              moveUpLabel={t('editor.moveUp')}
              moveDownLabel={t('editor.moveDown')}
              onReorder={next => {
                update(current =>
                  reorderSteps(
                    current,
                    next.map(step => step.id),
                  ),
                );
                track('editor_steps_reordered');
              }}
              testID="step-list"
            />
            <View ref={addRef} style={styles.add}>
              {issues.includes('stepsMissing') && (
                <StyledText variant="meta" danger accessibilityRole="alert">
                  {t('editor.stepsScreen.stepsMissing')}
                </StyledText>
              )}
            </View>
          </>
        ) : (
          <View style={styles.timeline}>
            <RecipePlanTimeline
              rows={planView.rows}
              totalSec={planView.totalSec}
              testID="steps-timeline"
            />
          </View>
        )}
        <View style={styles.links}>
          {view === 'list' && (
            <Button
              label={t('editor.stepsScreen.add')}
              icon="plus"
              variant="ghost"
              size="md"
              onPress={handleAddStep}
              testID="step-add"
            />
          )}
          <Button
            label={t('editor.stepsScreen.parallelize')}
            icon="timeline"
            variant="ghost"
            size="md"
            onPress={handleParallelize}
            isLoading={parallelize.isPending}
            isDisabled={draft.steps.length < MIN_STEPS_TO_PARALLELIZE}
            testID="steps-parallelize"
          />
        </View>
        {draft.beforeParallel && (
          <View style={styles.parallel}>
            <StyledText variant="note" accent testID="steps-parallel-gain">
              {t('editor.stepsScreen.parallelGain', {
                parallel: minutes(planView.totalSec),
                sequential: minutes(planView.sequentialSec),
              })}
            </StyledText>
            <Button
              label={t('editor.stepsScreen.revert')}
              variant="ghost"
              size="md"
              onPress={handleRevert}
              testID="steps-revert"
            />
          </View>
        )}
      </FormScroll>
      <View style={styles.footer}>
        <Button
          label={isPublic ? t('editor.stepsScreen.publish') : t('editor.stepsScreen.save')}
          onPress={handlePublish}
          isLoading={publish.isPending}
          testID="steps-publish"
        />
        <Button
          label={t('editor.stepsScreen.saveDraft')}
          variant="ghost"
          onPress={handleSaveDraft}
          testID="steps-save-draft"
        />
      </View>
      <PhotoPickSheet
        isOpen={sheet?.kind === 'photo'}
        hasPhoto={Boolean(target?.photo)}
        onPick={source => void pickStepPhoto(source)}
        onRemove={removeStepPhoto}
        onDismiss={closeSheet}
      />
      <PlaceSheet
        isOpen={sheet?.kind === 'place'}
        selected={target ? stepPlace(draft.tracks, target) : DEFAULT_PLACE}
        labelOf={placeLabel}
        onSelect={selectPlace}
        onDismiss={closeSheet}
      />
      <DurationSheet
        isOpen={sheet?.kind === 'duration'}
        durationSec={target?.durationSec}
        onSet={selectDuration}
        onDismiss={closeSheet}
      />
      <RingLabelSheet
        isOpen={sheet?.kind === 'ring'}
        ringLabel={target?.ringLabel}
        presetLabel={ringPresetLabel}
        onSet={(ringLabel, isCustom) => {
          if (target) changeStep(target.id, step => ({ ...step, ringLabel }));
          closeSheet();
          track('editor_step_ring_label_set', { is_custom: isCustom });
        }}
        onDismiss={closeSheet}
      />
      <EditorCloseSheet isOpen={isClosing} isBlank={isDraftBlank(draft)} onChoice={handleClose} />
    </Screen>
  );
};
