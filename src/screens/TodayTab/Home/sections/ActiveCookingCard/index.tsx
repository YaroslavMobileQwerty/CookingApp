import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { formatClock } from '~/domain/cooking/timers';
import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { RingProgress } from '~/shared/ui/components/RingProgress';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles from './styles';
import type { ActiveCookingCardProps } from './types';

const ICON_SHARE = 0.6;

// B1 · «Активне готування»: the nearest timer in its dish's ink; the card and «Повернутись» open F2.
// A ringing timer adds its own button, which confirms it without opening F2, as on the mini panel.
// With one quick timer and nothing else (`onFinishEarly`) «Готово раніше» stands for «Повернутись»
// and the card opens the timer's details (F3).
export const ActiveCookingCard = ({
  view,
  title,
  onOpen,
  onAcknowledge,
  onFinishEarly,
}: ActiveCookingCardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const ring = theme.metrics.homeCookingRing;
  const inner = theme.metrics.homeCookingRingInner;
  const { timer, step } = view;
  const process = timer?.process ?? step?.process;
  const ink = timer?.ink ?? step?.ink;
  const isRinging = view.state === 'ringing' && timer !== undefined;

  const more = view.moreCount > 0 ? t('home.active.more', { count: view.moreCount }) : undefined;
  const status = timer
    ? [timer.label, isRinging ? timer.call : formatClock(timer.remainingSec), more]
        .filter(Boolean)
        .join(' · ')
    : step && t('cooking.mini.step', step);

  return (
    <Card testID="home-active-cooking">
      <View style={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[title, status].filter(Boolean).join(', ')}
          onPress={onOpen}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          testID="home-active-open"
        >
          <RingProgress
            progress={timer && !isRinging ? timer.progress : 0}
            size={ring}
            thickness={(ring - inner) / 2}
            ink={ink}
          >
            {process && <ProcessIcon process={process} size={inner * ICON_SHARE} ink={ink} />}
          </RingProgress>
          <View style={styles.lines}>
            <StyledText variant="note" accent>
              {t('home.active.label')}
            </StyledText>
            <StyledText variant="button" numberOfLines={2}>
              {title}
            </StyledText>
            {status && (
              <StyledText variant="meta" secondary numberOfLines={2} testID="home-active-status">
                {status}
              </StyledText>
            )}
          </View>
        </Pressable>
        <View style={styles.actions}>
          {isRinging && (
            <Button
              label={timer.call}
              variant="secondary"
              size="md"
              onPress={() => onAcknowledge(timer.stepId)}
              testID="home-active-acknowledge"
            />
          )}
          {!onFinishEarly ? (
            <Button
              label={t('home.active.return')}
              size="md"
              onPress={onOpen}
              testID="home-active-return"
            />
          ) : (
            !isRinging && (
              <Button
                label={t('cooking.detail.finishEarly')}
                size="md"
                ink={ink}
                onPress={onFinishEarly}
                testID="home-active-finish-early"
              />
            )
          )}
        </View>
      </View>
    </Card>
  );
};
