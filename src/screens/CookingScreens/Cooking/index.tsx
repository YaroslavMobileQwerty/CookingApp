import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import {
  ADJUST_STEP_SEC,
  AUTO_ADVANCE_AFTER_TIMER_MS,
  AUTO_ADVANCE_MS,
  COLLAPSE_SCROLL_PT,
} from '~/domain/cooking/constants';
import {
  blockingTimers,
  isComplete,
  nextTodoStep,
  ringingTimers,
  runningTimers,
  stepCounts,
} from '~/domain/cooking/selectors';
import { isQuickTimer, isTimersOnly } from '~/domain/cooking/quickTimer';
import { formatClock } from '~/domain/cooking/timers';
import type { CookingSession } from '~/domain/cooking/types';
import {
  dishInk,
  forecastFinishAt,
  stepViews,
  type StepView,
  timelineView,
  timerViews,
} from '~/domain/cooking/view';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useNow } from '~/shared/hooks/useNow';
import { track } from '~/shared/services/analytics';
import { recordCooking } from '~/shared/services/history';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { sessionRecord } from '~/shared/store/history';
import { localStepPhoto } from '~/shared/services/stepPhotos';
import { useNotesStore } from '~/shared/store/notes';
import { useToastStore } from '~/shared/store/toast';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { CookingNoteSheet } from '~/widgets/CookingNoteSheet';
import type { TimerItem } from '~/widgets/TimerCard/types';
import { TimerDetailSheet } from '~/widgets/TimerDetailSheet';
import { TimersBlock } from '~/widgets/TimersBlock';

import { useTimersBlock } from './hooks/useTimersBlock';
import { CookingHeader } from './sections/CookingHeader';
import { FinalPage } from './sections/FinalPage';
import { StepPage } from './sections/StepPage';
import { ConfirmSheet } from './sheets/ConfirmSheet';
import { CookingExitSheet } from './sheets/CookingExitSheet';
import { CookingPlanSheet } from './sheets/CookingPlanSheet';
import type { PlanView } from './sheets/CookingPlanSheet/types';
import { DependencySheet } from './sheets/DependencySheet';
import { StepTimerSheet } from './sheets/StepTimerSheet';
import type { StepTimerTarget } from './sheets/StepTimerSheet/types';
import styles from './styles';

type ViewMethod = 'auto' | 'swipe' | 'plan' | 'peek' | 'timer_detail';
type OpenSheet =
  | { kind: 'none' }
  | { kind: 'plan' }
  | { kind: 'exit' }
  | { kind: 'exitConfirm' }
  | { kind: 'finishConfirm'; count: number }
  | { kind: 'note' }
  | { kind: 'stepTimer' }
  | { kind: 'detail'; stepId: string }
  | { kind: 'dependency'; view: StepView; blockingId: string };

const NONE: OpenSheet = { kind: 'none' };
const FINAL_PAGE = 'final';

type Page = StepView | typeof FINAL_PAGE;

const secondsSince = (at: number) => Math.round((Date.now() - at) / 1000);

// F2 · Готування (docs/06-interactions/F-cooking.md): one step on the screen, the timers block
// pinned above. Every session change goes through a cooking store action.
export const CookingScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { sessionId, expanded } = useLocalSearchParams<{ sessionId: string; expanded?: string }>();
  const session = useCookingSessionStore(state => state.session);
  const recipes = useCookingSessionStore(state => state.recipes);
  const hints = useCookingSessionStore(state => state.reminderHints);
  const store = useCookingSessionStore.getState;
  const addNote = useNotesStore(state => state.addNote);
  const notesByRecipe = useNotesStore(state => state.byRecipe);
  const showToast = useToastStore(state => state.show);
  const now = useNow();

  const isActive = session?.id === sessionId && session.status === 'active';
  // F10 · a session of quick timers only: no steps, the block open.
  const isTimersSession = session ? isTimersOnly(session) : false;
  const [isLeaving, setIsLeaving] = useState(false);
  const leaveTo = useRef<(() => void) | null>(null);
  const [sheet, setSheet] = useState<OpenSheet>(NONE);
  const [planView, setPlanView] = useState<PlanView>('list');
  const [flyingId, setFlyingId] = useState<string | null>(null);
  const [pageHeight, setPageHeight] = useState(0);
  const pager = useRef<FlatList<Page>>(null);
  const currentIndex = useRef(-1);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const shownAt = useRef(0);
  const pending = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dragStartY = useRef<number | null>(null);
  const expandedAtY = useRef(0);
  const scrollY = useRef(0);

  // F9 · a tap on a timer notification opens F2 with the block expanded; so does a timer
  // that is ringing already.
  const block = useTimersBlock(
    expanded === '1' || (session ? ringingTimers(session, now).length > 0 : false),
  );

  const views = useMemo(
    () => (session ? stepViews(session, recipes, now) : []),
    [session, recipes, now],
  );
  const timers: TimerItem[] = useMemo(
    () =>
      session
        ? timerViews(session, recipes, now, { defaultCall: t('cooking.ring.default'), hints })
        : [],
    [session, recipes, now, hints, t],
  );
  const pages: Page[] = useMemo(() => [...views, FINAL_PAGE], [views]);

  // F2 · «+»: the step on screen, or the last one on the final page.
  const stepView = views[Math.min(visibleIndex, views.length - 1)];
  const stepTimerTarget: StepTimerTarget | null = stepView
    ? {
        stepId: stepView.step.id,
        title: stepView.step.title,
        process: stepView.step.process,
        caption: stepView.trackLabel
          ? t('cooking.stepTimer.caption', {
              index: stepView.index + 1,
              track: stepView.trackLabel,
            })
          : t('cooking.stepTimer.captionNoTrack', { index: stepView.index + 1 }),
        ...(stepView.step.durationSec ? { durationSec: stepView.step.durationSec } : {}),
      }
    : null;

  const openStepTimer = () => {
    track('quick_timer_opened', { source: 'cooking' });
    setSheet({ kind: 'stepTimer' });
  };

  // The timer is a quick timer named after the step: it rings, extends and is acknowledged like
  // any other, and leaves the step itself as it is.
  const startStepTimer = (durationSec: number) => {
    if (!stepTimerTarget) return;
    setSheet(NONE);
    store().startQuickTimer({
      process: stepTimerTarget.process,
      label: stepTimerTarget.title,
      durationSec,
    });
  };
  const isMultiDish = (session?.recipes.length ?? 0) > 1;

  // The first page: where cooking stopped — the first `todo` step, else «Смачного!».
  const [initialIndex] = useState(() => {
    if (!session) return 0;
    const next = nextTodoStep(session);
    return next ? Math.max(0, session.order.indexOf(next)) : session.order.length;
  });

  useEffect(
    () => () => {
      pending.current.forEach(clearTimeout);
    },
    [],
  );

  // The pages take the height left under the timers block, which grows when the first chip
  // replaces the placeholder: keep the current step in place.
  useEffect(() => {
    if (pageHeight === 0 || currentIndex.current < 0) return;
    pager.current?.scrollToOffset({ offset: currentIndex.current * pageHeight, animated: false });
  }, [pageHeight]);

  // Leaving F2 on purpose («Згорнути», finish): let the navigation through once.
  useEffect(() => {
    if (!isLeaving) return;
    leaveTo.current?.();
    leaveTo.current = null;
  }, [isLeaving]);

  const leave = useCallback((navigate: () => void) => {
    leaveTo.current = navigate;
    setIsLeaving(true);
  }, []);

  const goBack = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace('/')),
    [router],
  );

  // A timers-only session closes itself once no timer runs or rings: F2 goes back (assumption).
  const wasTimersSession = useRef(false);
  useEffect(() => {
    if (isActive && isTimersSession) {
      wasTimersSession.current = true;
      return;
    }
    if (!isActive && wasTimersSession.current && !isLeaving) {
      wasTimersSession.current = false;
      leave(goBack);
    }
  }, [isActive, isTimersSession, isLeaving, leave, goBack]);

  const later = (ms: number, run: () => void) => {
    pending.current.push(setTimeout(run, ms));
  };

  const timersRunning = session ? runningTimers(session).length : 0;

  const openExit = useCallback(() => {
    const current = store().session;
    if (!current) return;
    // A timers-only session goes back at once, its timers running on (no F6; decided 08.12.2026).
    if (isTimersOnly(current)) {
      track('cooking_minimized', { timers_running: runningTimers(current).length });
      leave(goBack);
      return;
    }
    track('cooking_exit_opened', {
      steps_done: stepCounts(current).done,
      timers_running: runningTimers(current).length,
    });
    setSheet({ kind: 'exit' });
  }, [store, leave, goBack]);

  // F2 · «Системне «назад»»: the same as «×» — the session does not stop.
  usePreventRemove(isActive && !isLeaving, openExit);

  const showPage = (index: number, method: ViewMethod | null) => {
    const bounded = Math.max(0, Math.min(index, pages.length - 1));
    pager.current?.scrollToIndex({ index: bounded, animated: true });
    enterPage(bounded, method);
  };

  const enterPage = (index: number, method: ViewMethod | null) => {
    if (index === currentIndex.current) return;
    currentIndex.current = index;
    shownAt.current = Date.now();
    setVisibleIndex(index);
    const page = pages[index];
    if (method && page && page !== FINAL_PAGE) {
      track('cooking_step_viewed', { step_id: page.step.id, step_index: page.index, method });
    }
  };

  const indexOfStep = (stepId: string) => views.findIndex(view => view.step.id === stepId);

  const showNextTodo = (fromStepId: string, method: ViewMethod | null) => {
    const current = store().session;
    if (!current) return;
    const next = nextTodoStep(current, fromStepId);
    showPage(next ? indexOfStep(next) : views.length, method);
  };

  // F2 · the step's action: a timer starts and the screen moves on after the icon's flight; a
  // step without one is done and the screen moves on after 350 ms.
  const perform = (view: StepView) => {
    const stepId = view.step.id;
    if (view.step.durationSec) {
      store().startTimer(stepId);
      block.expand('timer_started');
      setFlyingId(stepId);
      later(AUTO_ADVANCE_AFTER_TIMER_MS, () => {
        setFlyingId(null);
        showNextTodo(stepId, 'auto');
        block.collapse('auto');
      });
      return;
    }
    store().completeStep(stepId, secondsSince(shownAt.current));
    later(AUTO_ADVANCE_MS, () => showNextTodo(stepId, 'auto'));
  };

  const act = (view: StepView) => {
    const current = store().session;
    if (!current) return;
    const blocking = blockingTimers(current, view.step.dependsOn)[0];
    if (blocking) {
      track('dependency_prompt_shown', { step_id: view.step.id, blocking_step_id: blocking });
      setSheet({ kind: 'dependency', view, blockingId: blocking });
      return;
    }
    perform(view);
  };

  const resolveDependency = (choice: 'stop_timer' | 'keep_timer') => {
    if (sheet.kind !== 'dependency') return;
    const { view, blockingId } = sheet;
    setSheet(NONE);
    track('dependency_prompt_resolved', { choice });
    if (choice === 'stop_timer') {
      const blocking = timers.find(timer => timer.stepId === blockingId);
      if (blocking?.status === 'ringing') store().acknowledge(blockingId, 'detail');
      else store().finishEarly(blockingId);
    }
    perform(view);
  };

  const openDetail = (timer: TimerItem, source: 'tap' | 'long_press') => {
    track('timer_detail_opened', {
      step_id: timer.stepId,
      remaining_sec: timer.remainingSec,
      source,
    });
    setSheet({ kind: 'detail', stepId: timer.stepId });
  };

  // A chip lives in the collapsed block, a card in the expanded one lying over it.
  const pressTimer = (timer: TimerItem, isCard: boolean) => {
    if (timer.hint) store().hideReminder(timer.stepId);
    if (timer.status === 'ringing') {
      store().acknowledge(timer.stepId, isCard ? 'card' : 'chip');
      block.collapseAfterAck();
      return;
    }
    if (timer.status === 'done') {
      block.toggle();
      return;
    }
    if (!isCard) {
      expandedAtY.current = scrollY.current;
      block.expand('tap');
      return;
    }
    openDetail(timer, 'tap');
  };

  const longPressTimer = (timer: TimerItem) => {
    if (timer.status === 'ringing') openDetail(timer, 'long_press');
  };

  // F2 · «Завершити готування»: one history entry per dish (H3), then F7.
  const recordHistory = (closed: CookingSession) =>
    recordCooking(sessionRecord(closed, recipes), Date.now());

  const finishCooking = () => {
    setSheet(NONE);
    const closed = store().finish();
    if (!closed) return;
    recordHistory(closed);
    leave(() =>
      router.replace({ pathname: '/cook/[sessionId]/finish', params: { sessionId: closed.id } }),
    );
  };

  const requestFinish = () => {
    const current = store().session;
    if (!current) return;
    const count = runningTimers(current).length;
    if (count > 0) setSheet({ kind: 'finishConfirm', count });
    else finishCooking();
  };

  const minimize = () => {
    track('cooking_minimized', { timers_running: timersRunning });
    setSheet(NONE);
    leave(goBack);
  };

  // F6 · «Завершити готування» after «Таймери зупиняться»: F7 when every step is done, else
  // back to the first dish's page with a toast.
  const abandon = () => {
    setSheet(NONE);
    const closed = store().abandon();
    if (!closed) return;
    // A timers-only session has no history and no F7.
    if (isTimersOnly(closed)) {
      leave(goBack);
      return;
    }
    if (isComplete(closed)) {
      recordHistory(closed);
      leave(() =>
        router.replace({ pathname: '/cook/[sessionId]/finish', params: { sessionId: closed.id } }),
      );
      return;
    }
    const firstRecipeId = closed.recipes[0]?.recipeId;
    showToast(t('cooking.exit.finishedToast'));
    leave(() =>
      firstRecipeId
        ? router.dismissTo({ pathname: '/recipe/[id]', params: { id: firstRecipeId } })
        : router.replace('/'),
    );
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const height = Math.round(event.nativeEvent.layout.height);
    if (height > 0 && height !== pageHeight) setPageHeight(height);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    scrollY.current = y;
    // F2 · «Область під розгорнутим блоком · Скрол на 80 pt»: only a scroll by hand.
    if (block.isExpanded && dragStartY.current !== null) {
      if (Math.abs(y - expandedAtY.current) > COLLAPSE_SCROLL_PT) block.collapse('scroll');
    }
  };

  const onScrollBeginDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    dragStartY.current = event.nativeEvent.contentOffset.y;
    if (block.isExpanded) expandedAtY.current = event.nativeEvent.contentOffset.y;
  };

  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageHeight === 0) return;
    const index = Math.round(event.nativeEvent.contentOffset.y / pageHeight);
    const byHand = dragStartY.current !== null;
    dragStartY.current = null;
    enterPage(index, byHand ? 'swipe' : null);
  };

  if (isLeaving) return null;

  if (!isActive || !session) {
    return (
      <Screen hasTopInset hasBottomInset testID="screen-F2">
        <EmptyState
          testID="cooking-missing"
          icon="clock"
          title={t('cooking.missing')}
          action={{ label: t('cooking.toHome'), onPress: () => router.replace('/') }}
        />
      </Screen>
    );
  }

  const visible = pages[visibleIndex];
  const visibleView = visible && visible !== FINAL_PAGE ? visible : views.at(-1);
  const headerRecipe = visibleView?.recipe ?? recipes[session.recipes[0]?.recipeId ?? ''];
  const detailTimer =
    sheet.kind === 'detail' ? (timers.find(timer => timer.stepId === sheet.stepId) ?? null) : null;
  const detailView = detailTimer ? views[indexOfStep(detailTimer.stepId)] : undefined;
  const timeline =
    sheet.kind === 'plan' ? timelineView(session, recipes) : { rows: [], totalSec: 0 };

  const renderPage = ({ item, index }: { item: Page; index: number }) => {
    if (item === FINAL_PAGE) {
      return (
        <FinalPage
          height={pageHeight}
          onFinish={requestFinish}
          onNote={() => setSheet({ kind: 'note' })}
        />
      );
    }
    const { step } = item;
    const action =
      step.actionLabel ?? t(step.durationSec ? 'cooking.step.startTimer' : 'cooking.step.done');
    const blocking =
      item.status === 'todo' ? blockingTimers(session, step.dependsOn)[0] : undefined;
    const blockingTimer = blocking ? timers.find(timer => timer.stepId === blocking) : undefined;
    const next = views[index + 1];
    const counterValues = { index: item.index + 1, total: views.length, track: item.trackLabel };
    return (
      <StepPage
        view={item}
        total={views.length}
        height={pageHeight}
        counter={
          item.trackLabel
            ? t('cooking.step.counterTrack', counterValues)
            : t('cooking.step.counter', counterValues)
        }
        dishTitle={isMultiDish ? item.recipe.title : undefined}
        ingredientLabels={item.ingredients.map(format.ingredient)}
        photoUri={localStepPhoto(step.photo)}
        actionLabel={
          step.durationSec
            ? t('cooking.step.withDuration', {
                action,
                duration: format.duration(step.durationSec),
              })
            : action
        }
        waitingHint={
          blockingTimer
            ? t('cooking.step.stillRunning', {
                label: blockingTimer.label,
                time: formatClock(blockingTimer.remainingSec),
              })
            : undefined
        }
        nextHint={next ? t('cooking.step.nextHint', { title: next.step.title }) : undefined}
        isFlying={flyingId === step.id}
        onAction={() => act(item)}
        onNext={() => {
          track('cooking_next_step_tapped', { step_index: item.index });
          showNextTodo(step.id, null);
        }}
        onUndo={() => store().undo(step.id)}
        onPeek={() => showPage(index + 1, 'peek')}
      />
    );
  };

  const dependencyTimer =
    sheet.kind === 'dependency'
      ? timers.find(timer => timer.stepId === sheet.blockingId)
      : undefined;

  return (
    <Screen lined hasTopInset hasBottomInset testID="screen-F2">
      <CookingHeader
        title={isTimersSession ? t('cooking.quickTimer.title') : (headerRecipe?.title ?? '')}
        ink={isMultiDish ? visibleView?.ink : undefined}
        dishCaption={
          isMultiDish && visibleView
            ? t('cooking.header.dishOf', {
                index: visibleView.dishIndex + 1,
                total: session.recipes.length,
              })
            : undefined
        }
        onClose={openExit}
        isBack={isTimersSession}
        onPlan={
          isTimersSession
            ? undefined
            : () => {
                track('cooking_plan_opened', { step_index: Math.max(0, currentIndex.current) });
                setSheet({ kind: 'plan' });
              }
        }
      />
      {isTimersSession ? (
        <View style={styles.timersOnly}>
          <TimersBlock
            timers={timers}
            isExpanded
            onTimerPress={timer => pressTimer(timer, true)}
            onTimerLongPress={longPressTimer}
            testID="timers-block-expanded"
          />
        </View>
      ) : (
        <View style={styles.body}>
          <View style={[styles.timers, styles.timersRow]}>
            <View style={styles.timersBlock}>
              <TimersBlock
                timers={timers}
                isExpanded={false}
                onTimerPress={timer => pressTimer(timer, false)}
                onTimerLongPress={longPressTimer}
                testID="timers-block"
              />
            </View>
            {stepTimerTarget && (
              <IconButton
                icon="plus"
                accessibilityLabel={t('cooking.stepTimer.add')}
                onPress={openStepTimer}
                testID="cooking-timer-add"
              />
            )}
          </View>
          {block.isExpanded && timers.length > 0 && (
            <View style={styles.overlay}>
              <TimersBlock
                timers={timers}
                isExpanded
                onTimerPress={timer => pressTimer(timer, true)}
                onTimerLongPress={longPressTimer}
                testID="timers-block-expanded"
              />
            </View>
          )}
          <View style={styles.pager} onLayout={onLayout} testID="cooking-pager-area">
            {pageHeight > 0 && (
              <FlatList
                ref={pager}
                data={pages}
                keyExtractor={item => (item === FINAL_PAGE ? FINAL_PAGE : item.step.id)}
                renderItem={renderPage}
                getItemLayout={(_, index) => ({
                  length: pageHeight,
                  offset: pageHeight * index,
                  index,
                })}
                initialScrollIndex={initialIndex}
                onLayout={() => {
                  if (currentIndex.current === -1) enterPage(initialIndex, null);
                }}
                pagingEnabled
                showsVerticalScrollIndicator={false}
                onScroll={onScroll}
                onScrollBeginDrag={onScrollBeginDrag}
                onMomentumScrollEnd={onMomentumScrollEnd}
                scrollEventThrottle={16}
                testID="cooking-pager"
              />
            )}
          </View>
        </View>
      )}

      <StepTimerSheet
        isOpen={sheet.kind === 'stepTimer'}
        target={stepTimerTarget}
        onPresetTap={sec => track('quick_timer_preset_tapped', { duration_sec: sec })}
        onStart={startStepTimer}
        onDismiss={() => setSheet(NONE)}
      />
      <CookingPlanSheet
        isOpen={sheet.kind === 'plan'}
        steps={views}
        isMultiDish={isMultiDish}
        forecast={t('cooking.plan.forecast', {
          time: format.clockTime(forecastFinishAt(session, recipes, now)),
        })}
        timelineRows={timeline.rows}
        timelineTotalSec={timeline.totalSec}
        view={planView}
        onViewChange={next => {
          setPlanView(next);
          track('cooking_plan_view_changed', { view: next });
        }}
        onStepPress={view => {
          track('cooking_plan_step_tapped', {
            step_id: view.step.id,
            step_index: view.index,
            status: view.status,
          });
          setSheet(NONE);
          showPage(indexOfStep(view.step.id), 'plan');
        }}
        onMarkDone={view => store().completeStep(view.step.id, 0)}
        onSkip={view => store().skip(view.step.id)}
        onUndo={view => store().undo(view.step.id)}
        onDismiss={() => setSheet(NONE)}
      />

      <CookingExitSheet
        isOpen={sheet.kind === 'exit'}
        timersRunning={timersRunning}
        onMinimize={minimize}
        onFinish={() => setSheet({ kind: 'exitConfirm' })}
        onDismiss={() => setSheet(NONE)}
      />

      <ConfirmSheet
        code="sheet_cooking_exit_confirm"
        isOpen={sheet.kind === 'exitConfirm'}
        title={t('cooking.exit.confirmTitle')}
        body={t('cooking.exit.confirmBody')}
        confirmLabel={t('cooking.exit.confirm')}
        cancelLabel={t('cooking.exit.cancel')}
        onConfirm={abandon}
        onDismiss={() => setSheet(NONE)}
        testID="exit-confirm"
      />

      <ConfirmSheet
        code="sheet_cooking_finish_confirm"
        isOpen={sheet.kind === 'finishConfirm'}
        title={t('cooking.final.confirmTitle', {
          count: sheet.kind === 'finishConfirm' ? sheet.count : 0,
        })}
        confirmLabel={t('cooking.final.confirm')}
        cancelLabel={t('cooking.final.cancel')}
        onConfirm={finishCooking}
        onDismiss={() => setSheet(NONE)}
        testID="finish-confirm"
      />

      <TimerDetailSheet
        isOpen={sheet.kind === 'detail' && detailTimer !== null}
        timer={detailTimer}
        stepText={detailView?.step.text ?? ''}
        ingredientLabels={detailView?.ingredients.map(format.ingredient) ?? []}
        notes={(detailView ? (notesByRecipe[detailView.recipe.id] ?? []) : []).map(
          note => note.text,
        )}
        dishTitle={isMultiDish ? detailView?.recipe.title : undefined}
        onMinus={() => detailTimer && store().adjust(detailTimer.stepId, -ADJUST_STEP_SEC)}
        onPlus={() => detailTimer && store().adjust(detailTimer.stepId, ADJUST_STEP_SEC)}
        onFinishEarly={() => {
          if (detailTimer) store().finishEarly(detailTimer.stepId);
          setSheet(NONE);
        }}
        onGoToStep={
          detailTimer && isQuickTimer(session, detailTimer.stepId)
            ? undefined
            : () => {
                setSheet(NONE);
                if (detailTimer) showPage(indexOfStep(detailTimer.stepId), 'timer_detail');
              }
        }
        onAcknowledge={() => {
          if (detailTimer) store().acknowledge(detailTimer.stepId, 'detail');
          setSheet(NONE);
          block.collapseAfterAck();
        }}
        onExtend={() => {
          if (detailTimer) store().extend(detailTimer.stepId);
          setSheet(NONE);
        }}
        onDismiss={() => setSheet(NONE)}
      />

      <DependencySheet
        isOpen={sheet.kind === 'dependency'}
        title={t('cooking.dependency.title', {
          label: dependencyTimer?.label ?? '',
          time: formatClock(dependencyTimer?.remainingSec ?? 0),
        })}
        onStopTimer={() => resolveDependency('stop_timer')}
        onLetRun={() => resolveDependency('keep_timer')}
        onDismiss={() => setSheet(NONE)}
      />

      <CookingNoteSheet
        isOpen={sheet.kind === 'note'}
        dishes={session.recipes.flatMap((item, index) => {
          const recipe = recipes[item.recipeId];
          return recipe ? [{ recipeId: recipe.id, title: recipe.title, ink: dishInk(index) }] : [];
        })}
        initialRecipeId={views.at(-1)?.recipe.id ?? session.recipes[0]?.recipeId ?? ''}
        onSave={(recipeId, text) => {
          addNote(recipeId, text, Date.now(), 'cooking');
          track('cooking_note_added', {
            recipe_id: recipeId,
            source: 'final_step',
            length: text.length,
          });
          setSheet(NONE);
        }}
        onDismiss={() => setSheet(NONE)}
      />
    </Screen>
  );
};
