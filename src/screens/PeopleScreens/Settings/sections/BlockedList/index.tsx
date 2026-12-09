import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Button } from '~/shared/ui/components/Button';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { PersonRow } from '~/widgets/PersonRow';

import styles from './styles';
import type { BlockedListProps } from './types';

const LOADING_ROWS = 2;

// I5 · «Заблоковані»: «Розблокувати» lifts the block at once. Under a person blocked from a
// recipe report (I6), the recipe it was: the reporter may never have seen the author's name.
export const BlockedList = ({
  people,
  isLoading,
  isError,
  isRetrying,
  onRetry,
  onUnblock,
  busyId,
}: BlockedListProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  if (isLoading) {
    return (
      <View style={styles.loading} testID="settings-blocked-loading">
        {Array.from({ length: LOADING_ROWS }, (_, index) => (
          <Skeleton key={index} height={theme.metrics.listItem} />
        ))}
      </View>
    );
  }
  if (isError || !people) {
    return (
      <View style={styles.state}>
        <ErrorState
          icon="people"
          title={t('people.failed')}
          onRetry={onRetry}
          isRetrying={isRetrying}
          testID="settings-blocked-error"
        />
      </View>
    );
  }
  if (people.length === 0) {
    return (
      <View style={styles.state}>
        <StyledText variant="body" secondary isCentered testID="settings-blocked-empty">
          {t('settings.blocked.empty')}
        </StyledText>
      </View>
    );
  }
  return (
    <View>
      {people.map((person, index) => (
        <PersonRow
          key={person.id}
          name={person.name || t('people.noName')}
          avatarPath={person.avatarPath}
          subtitle={
            person.reportedRecipeTitle
              ? t('settings.blocked.fromReport', { title: person.reportedRecipeTitle })
              : undefined
          }
          hasDivider={index > 0}
          trailing={
            <Button
              label={t('settings.blocked.unblock')}
              size="md"
              variant="secondary"
              onPress={() => onUnblock(person)}
              isLoading={busyId === person.id}
              isDisabled={busyId !== null && busyId !== person.id}
              testID={`settings-unblock-${person.id}`}
            />
          }
          testID={`settings-blocked-${person.id}`}
        />
      ))}
    </View>
  );
};
