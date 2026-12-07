import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { formatClock } from '~/domain/cooking/timers';
import { usePressed } from '~/shared/hooks/usePressed';
import { Icon } from '~/shared/ui/icons/Icon';
import { RingProgress } from '~/shared/ui/components/RingProgress';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles from './styles';
import type { CookingMiniPanelProps } from './types';

const ICON_SHARE = 0.7;

// F8 · Міні-панель готування: a pill above the tab bar while a session runs. It shows the
// nearest timer in its dish's ink with «+N» for the rest, or the current step when no timer runs.
// A ringing timer fills the pill with the ink and adds the confirm button. There is no swipe:
// the session is ended on F6.
export const CookingMiniPanel = ({
  view,
  onPress,
  onAcknowledge,
  testID,
}: CookingMiniPanelProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const ring = theme.metrics.miniPanelRing;
  const inner = theme.metrics.miniPanelRingInner;
  const { timer, step } = view;
  const process = timer?.process ?? step?.process;
  const ink = timer?.ink ?? step?.ink;
  const isRinging = view.state === 'ringing' && timer !== undefined;
  const stepLine = step && t('cooking.mini.step', step);

  const headline = timer
    ? isRinging
      ? timer.call
      : formatClock(timer.remainingSec)
    : (stepLine ?? t('cooking.mini.open'));
  const accessibilityLabel = timer
    ? isRinging
      ? t('cooking.timers.ringing', { label: timer.label, call: timer.call })
      : t('cooking.timers.running', { label: timer.label, time: formatClock(timer.remainingSec) })
    : stepLine;

  return (
    <View style={[styles.panel, isRinging && styles.ringing(timer.ink)]} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('cooking.mini.open')}
        accessibilityHint={accessibilityLabel}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[styles.open, isPressed && styles.pressed]}
        testID={testID && `${testID}-open`}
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
          <View style={styles.headline}>
            <StyledText
              variant={timer ? 'timerSm' : 'buttonSm'}
              onAccent={isRinging}
              numberOfLines={1}
            >
              {headline}
            </StyledText>
            {timer && (
              <View style={styles.label}>
                <StyledText
                  variant="noteXs"
                  ink={isRinging ? undefined : timer.ink}
                  onAccent={isRinging}
                  numberOfLines={1}
                >
                  {timer.label}
                </StyledText>
              </View>
            )}
          </View>
          {timer && stepLine && (
            <StyledText
              variant="micro"
              secondary={!isRinging}
              onAccent={isRinging}
              numberOfLines={1}
            >
              {stepLine}
            </StyledText>
          )}
        </View>
        {view.moreCount > 0 && (
          <View style={[styles.more, isRinging && styles.moreRinging]}>
            <StyledText variant="tag" onAccent={isRinging}>
              {t('cooking.mini.more', { count: view.moreCount })}
            </StyledText>
          </View>
        )}
      </Pressable>
      {isRinging && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('cooking.mini.acknowledge', { label: timer.label })}
          onPress={() => onAcknowledge(timer.stepId)}
          hitSlop={theme.hitSlop.sm}
          style={styles.acknowledge}
          testID={testID && `${testID}-acknowledge`}
        >
          <Icon name="check" size={theme.metrics.tabBarIcon} ink={timer.ink} />
        </Pressable>
      )}
    </View>
  );
};
