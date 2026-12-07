import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { MAX_DISCOVER_SERVINGS, MIN_DISCOVER_SERVINGS, TIME_LIMITS } from '~/domain/discover/match';
import { Card } from '~/shared/ui/components/Card';
import { Chip } from '~/shared/ui/components/Chip';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { TimeStepProps } from './types';

const LAST_LIMIT = TIME_LIMITS[TIME_LIMITS.length - 1];

// C3 · крок 3 «Час і порції»: one time chip, servings from 1 to 12.
export const TimeStep = ({ timeLimitMin, onTimeLimit, servings, onServings }: TimeStepProps) => {
  const { t } = useTranslation();
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <View style={styles.group}>
        <StyledText variant="overline" secondary accessibilityRole="header">
          {t('discover.time.title')}
        </StyledText>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {TIME_LIMITS.map(limit => (
            <Chip
              key={limit}
              label={
                limit === LAST_LIMIT
                  ? t('discover.time.atLeast', { minutes: limit })
                  : t('discover.time.upTo', { minutes: limit })
              }
              isSelected={limit === timeLimitMin}
              onPress={() => onTimeLimit(limit)}
              testID={`discover-time-${limit}`}
            />
          ))}
        </View>
      </View>
      <Card>
        <View style={styles.servings}>
          <StyledText variant="bodyLg" semibold>
            {t('discover.servings.title')}
          </StyledText>
          <Stepper
            value={String(servings)}
            caption={t('discover.servings.unit', { count: servings })}
            onDecrease={() => onServings(servings - 1)}
            onIncrease={() => onServings(servings + 1)}
            canDecrease={servings > MIN_DISCOVER_SERVINGS}
            canIncrease={servings < MAX_DISCOVER_SERVINGS}
            testID="discover-servings"
          />
        </View>
      </Card>
    </ScrollView>
  );
};
