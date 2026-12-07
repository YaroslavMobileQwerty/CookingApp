import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toast } from '~/shared/ui/components/Toast';

import styles from './styles';

const LABEL = {
  sheet: 'BottomSheet',
  toast: 'Toast',
  empty: 'EmptyState · ErrorState',
  skeleton: 'Skeleton',
} as const;
// How long the sample retry spins.
const RETRY_DEMO_MS = 1500;
const noop = () => {};

export const FeedbackSection = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    if (!isRetrying) return undefined;
    const timeout = setTimeout(() => setIsRetrying(false), RETRY_DEMO_MS);
    return () => clearTimeout(timeout);
  }, [isRetrying]);

  return (
    <View style={styles.section}>
      <StyledText variant="micro" secondary>
        {LABEL.sheet}
      </StyledText>
      <Button
        label={t('devGallery.openSheet')}
        variant="secondary"
        onPress={() => setIsSheetOpen(true)}
      />
      <BottomSheet
        code="sheet_dev_gallery"
        isOpen={isSheetOpen}
        onDismiss={() => setIsSheetOpen(false)}
        hasCloseButton
      >
        <StyledText variant="heading">{t('devGallery.sheetTitle')}</StyledText>
        <StyledText variant="body" secondary>
          {t('devGallery.body')}
        </StyledText>
        <Button label={t('devGallery.done')} onPress={() => setIsSheetOpen(false)} />
      </BottomSheet>

      <StyledText variant="micro" secondary>
        {LABEL.toast}
      </StyledText>
      <Toast message={t('devGallery.saved')} />
      <Toast
        message={t('devGallery.recipeDeleted')}
        actionLabel={t('devGallery.undo')}
        onAction={noop}
      />

      <StyledText variant="micro" secondary>
        {LABEL.empty}
      </StyledText>
      <EmptyState
        icon="book"
        title={t('devGallery.emptyTitle')}
        message={t('devGallery.emptyMessage')}
        action={{ label: t('devGallery.emptyAction'), onPress: noop }}
        secondaryAction={{ label: t('devGallery.emptySecondary'), onPress: noop }}
      />
      <ErrorState
        icon="globe"
        title={t('devGallery.errorTitle')}
        message={t('devGallery.errorMessage')}
        onRetry={() => setIsRetrying(true)}
        isRetrying={isRetrying}
      />

      <StyledText variant="micro" secondary>
        {LABEL.skeleton}
      </StyledText>
      <View style={styles.row}>
        <Skeleton width={theme.metrics.avatar} height={theme.metrics.avatar} isRound />
        <View style={styles.lines}>
          <Skeleton height={theme.space.s16} />
          <Skeleton height={theme.space.s12} width={theme.metrics.stateIllustration} />
        </View>
      </View>
      <Skeleton height={theme.metrics.listItem} />
    </View>
  );
};
