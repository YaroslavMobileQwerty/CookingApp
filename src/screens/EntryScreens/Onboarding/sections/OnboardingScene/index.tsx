import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { useNow } from '~/shared/hooks/useNow';
import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { Chip } from '~/shared/ui/components/Chip';
import { DottedRow } from '~/shared/ui/components/DottedRow';
import { StyledText } from '~/shared/ui/components/StyledText';
import { timing } from '~/shared/ui/motion';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';
import { RecipeCard } from '~/widgets/RecipeCard';
import type { TimerItem } from '~/widgets/TimerCard/types';
import { TimersBlock } from '~/widgets/TimersBlock';

import styles from './styles';
import type { OnboardingSceneProps } from './types';

const noop = () => undefined;
// Outside render: the scene's clock starts when it mounts.
const nowMs = () => Date.now();

// Each line of a scene rises in after the one before; with Reduce Motion it is simply there.
const rise = (order: number) =>
  FadeInDown.duration(timing.slow.duration)
    .delay(order * timing.normal.duration)
    .reduceMotion(timing.slow.reduceMotion);

// The sample timers: how long each runs and how much was left when the scene came into view.
const SAMPLE_TIMERS = [
  { key: 'pasta', ink: 'first', process: 'pot', totalSec: 600, leftSec: 452 },
  { key: 'mince', ink: 'second', process: 'pan', totalSec: 300, leftSec: 185 },
  { key: 'onion', ink: 'third', process: 'pan', totalSec: 240, leftSec: 0 },
] as const;

// A2 · «Процеси йдуть паралельно»: three timers counting down over the step on screen.
const ParallelScene = ({ isActive }: { isActive: boolean }) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [startedAt] = useState(nowMs);
  const now = useNow();
  const elapsedSec = isActive ? Math.floor((now - startedAt) / 1000) : 0;

  const timers: TimerItem[] = SAMPLE_TIMERS.map(sample => {
    const remainingSec = Math.max(0, sample.leftSec - elapsedSec);
    return {
      stepId: `sample-${sample.key}`,
      label: t(`entry.onboarding.demo.timers.${sample.key}`),
      call: '',
      ink: sample.ink,
      process: sample.process,
      status: remainingSec > 0 ? 'running' : 'done',
      remainingSec,
      overdueSec: 0,
      progress: 1 - remainingSec / sample.totalSec,
    };
  });

  return (
    <>
      <TimersBlock timers={timers} isExpanded onTimerPress={noop} onTimerLongPress={noop} />
      <Animated.View entering={rise(2)}>
        <Card>
          <View style={styles.step}>
            <ProcessAnimation
              process="pan"
              state="running"
              size={theme.metrics.homeCookingRing}
              ink="second"
            />
            <View style={styles.stepText}>
              <StyledText variant="overline" secondary>
                {t('entry.onboarding.demo.stepCounter')}
              </StyledText>
              <StyledText variant="titleSm">{t('entry.onboarding.demo.stepTitle')}</StyledText>
            </View>
          </View>
        </Card>
      </Animated.View>
    </>
  );
};

// A2 · «Рецепт під себе»: a recipe page with a line crossed out and the cook's own lines.
const NotebookScene = () => {
  const { t } = useTranslation();

  return (
    <Card>
      <View style={styles.page}>
        <StyledText variant="titleMd">{t('entry.onboarding.demo.notebook.title')}</StyledText>
        <DottedRow
          name={t('entry.onboarding.demo.notebook.spaghetti')}
          quantity={t('entry.onboarding.demo.notebook.spaghettiQty')}
        />
        <DottedRow
          name={t('entry.onboarding.demo.notebook.mince')}
          quantity={t('entry.onboarding.demo.notebook.minceQty')}
        />
        <Animated.View entering={rise(1)} style={styles.struck}>
          <StyledText variant="body" secondary isStruckThrough>
            {t('entry.onboarding.demo.notebook.cream')}
          </StyledText>
        </Animated.View>
        <Animated.View entering={rise(2)}>
          <DottedRow
            name={t('entry.onboarding.demo.notebook.sourCream')}
            quantity={t('entry.onboarding.demo.notebook.sourCreamQty')}
            isHandwritten
          />
        </Animated.View>
        <Animated.View entering={rise(3)} style={styles.note}>
          <StyledText variant="note" accent>
            {t('entry.onboarding.demo.notebook.note')}
          </StyledText>
        </Animated.View>
      </View>
    </Card>
  );
};

const PRODUCTS = ['chicken', 'rice', 'broccoli'] as const;

// A2 · «Підкажемо, що приготувати»: the products at home, the recipe they make, the missing one
// going to the shopping list.
const DiscoverScene = () => {
  const { t } = useTranslation();

  return (
    <>
      <View style={styles.chips}>
        {PRODUCTS.map(product => (
          <Chip
            key={product}
            label={t(`entry.onboarding.demo.discover.${product}`)}
            isSelected
            onPress={noop}
          />
        ))}
      </View>
      <Animated.View entering={rise(1)}>
        <Card>
          <RecipeCard
            title={t('entry.onboarding.demo.discover.recipe')}
            meta={t('entry.onboarding.demo.discover.meta')}
            parallel={t('entry.onboarding.demo.discover.parallel')}
            process="pan"
            hasDivider={false}
            onPress={noop}
          />
        </Card>
      </Animated.View>
      <Animated.View entering={rise(2)} style={styles.shopping}>
        <Button
          label={t('entry.onboarding.demo.discover.shopping')}
          icon="cart"
          variant="secondary"
          size="md"
          onPress={noop}
        />
      </Animated.View>
    </>
  );
};

// A2 · the top half of a slide: a still, untouchable scene built from the real widgets, so the
// first look at the app is the app itself. Hidden from screen readers: the slide's title and text
// say the same thing.
export const OnboardingScene = ({ slide, isActive, testID }: OnboardingSceneProps) => (
  <View
    style={styles.scene}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    testID={testID}
  >
    {slide === 'parallel' && <ParallelScene isActive={isActive} />}
    {slide === 'notebook' && <NotebookScene />}
    {slide === 'discover' && <DiscoverScene />}
  </View>
);
