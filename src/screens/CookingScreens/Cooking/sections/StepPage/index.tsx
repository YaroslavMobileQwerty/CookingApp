import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { ICON_FLY_MS } from '~/domain/cooking/constants';
import { processGroup } from '~/domain/cooking/process';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { ProgressBar } from '~/shared/ui/components/ProgressBar';
import { StyledText } from '~/shared/ui/components/StyledText';
import { loopEasing, useReduceMotion } from '~/shared/ui/motion';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';

import { StepPhoto } from './StepPhoto';
import styles from './styles';
import type { StepPageProps } from './types';

// How far up the icon flies before it becomes the round timer, as a share of the page.
const FLIGHT_SHARE = 0.45;
const FLIGHT_SCALE = 0.4;

// F2 · one step on the screen: counter and dots, the big process icon, the handwritten title,
// the text, this step's ingredients, then the action — or the step's state and «Наступний крок».
export const StepPage = ({
  view,
  total,
  height,
  counter,
  dishTitle,
  ingredientLabels,
  actionLabel,
  waitingHint,
  nextHint,
  isFlying,
  photoUri,
  onAction,
  onNext,
  onUndo,
  onPeek,
}: StepPageProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const isReducedMotion = useReduceMotion();
  const flight = useSharedValue(0);
  const { step, status, ink } = view;
  const hasTimer = Boolean(step.durationSec);
  // A photo the device turned out not to have gives the step its big icon back.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const shownUri = photoUri !== undefined && photoUri !== failedUri ? photoUri : undefined;
  const hasPhoto = shownUri !== undefined;

  useEffect(() => {
    flight.value = isFlying
      ? withTiming(1, {
          duration: ICON_FLY_MS,
          easing: loopEasing.easing,
          reduceMotion: loopEasing.reduceMotion,
        })
      : 0;
  }, [isFlying, flight]);

  const iconStyle = useAnimatedStyle(() =>
    isReducedMotion
      ? { opacity: 1 - flight.value }
      : {
          opacity: 1 - flight.value,
          transform: [
            { translateY: -height * FLIGHT_SHARE * flight.value },
            { scale: 1 - (1 - FLIGHT_SCALE) * flight.value },
          ],
        },
  );

  const iconState =
    status === 'running'
      ? 'running'
      : status === 'ringing'
        ? 'attention'
        : status === 'done'
          ? 'done'
          : 'waiting';

  return (
    <View style={styles.page(height)} testID={`step-page-${step.id}`}>
      {/* F2 · «Крок N / M» and under it a line across the page (decision of 07.12.2026). */}
      <View style={styles.top}>
        <StyledText variant="overline" secondary numberOfLines={1}>
          {counter}
        </StyledText>
        <ProgressBar
          progress={(view.index + 1) / total}
          ink={ink}
          accessibilityLabel={counter}
          testID="step-progress"
        />
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={[styles.bodyContent, hasPhoto && styles.bodyContentPhoto]}
        nestedScrollEnabled
      >
        {hasPhoto ? (
          <StepPhoto
            uri={shownUri}
            onError={() => setFailedUri(shownUri)}
            accessibilityLabel={step.title}
            testID="step-photo"
            badge={
              <Animated.View style={[styles.badge, iconStyle]}>
                <ProcessAnimation
                  process={processGroup(step.process)}
                  state={iconState}
                  size={theme.metrics.stepPhotoBadgeGlyph}
                  ink={ink}
                />
              </Animated.View>
            }
          />
        ) : (
          <Animated.View style={[styles.icon, iconStyle]}>
            <ProcessAnimation
              process={processGroup(step.process)}
              state={iconState}
              size={theme.metrics.stepIconGlyph}
              ink={ink}
            />
          </Animated.View>
        )}
        {dishTitle && (
          <StyledText variant="tag" ink={ink} isCentered={!hasPhoto}>
            {dishTitle}
          </StyledText>
        )}
        <StyledText variant="titleLg" ink={ink} isCentered={!hasPhoto} accessibilityRole="header">
          {step.title}
        </StyledText>
        <StyledText variant="bodyLg" isCentered={!hasPhoto}>
          {step.text}
        </StyledText>
        {ingredientLabels.length > 0 && (
          <View style={[styles.chips, hasPhoto && styles.chipsPhoto]}>
            {ingredientLabels.map(label => (
              <Chip key={label} variant="dashed" label={label} />
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.actions}>
        {status === 'todo' && (
          <>
            {waitingHint && (
              <View style={styles.state}>
                <StyledText variant="note" secondary isCentered>
                  {waitingHint}
                </StyledText>
              </View>
            )}
            <Button
              label={actionLabel}
              ink={ink}
              onPress={onAction}
              testID={hasTimer ? 'step-start-timer' : 'step-done'}
            />
          </>
        )}
        {status !== 'todo' && (
          <>
            <View style={styles.state}>
              <StyledText variant="note" secondary isCentered>
                {status === 'running' || status === 'ringing'
                  ? t('cooking.step.stateRunning')
                  : status === 'skipped'
                    ? t('cooking.step.skipped')
                    : t('cooking.step.stateDone')}
              </StyledText>
            </View>
            <Button
              label={t('cooking.step.next')}
              variant="secondary"
              onPress={onNext}
              testID="step-next"
            />
            {status === 'done' && !hasTimer && (
              <Button
                label={t('cooking.step.undo')}
                variant="ghost"
                onPress={onUndo}
                testID="step-undo"
              />
            )}
          </>
        )}
        {nextHint && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={nextHint}
            onPress={onPeek}
            style={styles.peek}
            testID="step-peek"
          >
            <StyledText variant="note" secondary isCentered numberOfLines={1}>
              {nextHint}
            </StyledText>
          </Pressable>
        )}
      </View>
    </View>
  );
};
