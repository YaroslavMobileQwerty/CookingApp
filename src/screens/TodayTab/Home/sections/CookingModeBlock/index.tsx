import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import type { TimerItem } from '~/widgets/TimerCard/types';
import { TimerChip } from '~/widgets/TimerChip';

import styles from './styles';
import type { CookingModeBlockProps } from './types';

const noop = () => undefined;

// B1 · «Режим готування» for someone who has not cooked here yet (decision of 05.12.2026): what the
// mode is, a picture of three timers, «Знайди рецепт» and «Почати готування».
export const CookingModeBlock = ({ onSearch, onStart }: CookingModeBlockProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  const sample: TimerItem[] = [
    {
      stepId: 'sample-pasta',
      label: t('home.cookingMode.sample.pasta'),
      call: '',
      ink: 'first',
      process: 'pot',
      status: 'running',
      remainingSec: 452,
      overdueSec: 0,
      progress: 0.3,
    },
    {
      stepId: 'sample-mince',
      label: t('home.cookingMode.sample.mince'),
      call: '',
      ink: 'second',
      process: 'pan',
      status: 'running',
      remainingSec: 185,
      overdueSec: 0,
      progress: 0.62,
    },
    {
      stepId: 'sample-onion',
      label: t('home.cookingMode.sample.onion'),
      call: '',
      ink: 'third',
      process: 'pan',
      status: 'done',
      remainingSec: 0,
      overdueSec: 0,
      progress: 1,
    },
  ];

  return (
    <Card testID="home-cooking-mode">
      <View style={styles.content}>
        <View>
          <StyledText variant="noteLg" accent>
            {t('home.cookingMode.label')}
          </StyledText>
          <StyledText variant="button" accessibilityRole="header">
            {t('home.cookingMode.title')}
          </StyledText>
          <StyledText variant="caption" secondary>
            {t('home.cookingMode.text')}
          </StyledText>
        </View>
        <View
          style={styles.sample}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {sample.map(timer => (
            <TimerChip key={timer.stepId} timer={timer} onPress={noop} compact />
          ))}
        </View>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel={t('home.cookingMode.search')}
          onPress={onSearch}
          style={({ pressed }) => [styles.search, pressed && styles.pressed]}
          testID="home-cooking-search"
        >
          <Icon name="search" size={theme.metrics.tabBarIcon} intent="secondary" />
          <StyledText variant="body" secondary numberOfLines={1}>
            {t('home.cookingMode.search')}
          </StyledText>
        </Pressable>
        <Button
          label={t('home.cookingMode.start')}
          icon="timer"
          size="md"
          onPress={onStart}
          testID="home-cooking-start"
        />
      </View>
    </Card>
  );
};
