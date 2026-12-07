import { useTranslation } from 'react-i18next';

import { EmptyState } from '~/shared/ui/components/EmptyState';

import type { ErrorStateProps } from './types';

// J-system · «Екран або блок не завантажився»: an explanation and «Спробувати ще».
export const ErrorState = ({
  icon,
  title,
  message,
  onRetry,
  isRetrying = false,
  testID,
}: ErrorStateProps) => {
  const { t } = useTranslation();

  return (
    <EmptyState
      icon={icon}
      title={title}
      message={message}
      action={{ label: t('common.retry'), onPress: onRetry, isLoading: isRetrying }}
      testID={testID}
    />
  );
};
