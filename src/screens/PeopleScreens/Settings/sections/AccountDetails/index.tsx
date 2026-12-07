import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListItem } from '~/shared/ui/components/ListItem';

import type { AccountDetailsProps } from './types';

// I5 · «Акаунт»: email, linked sign-ins, «Вийти» and «Видалити акаунт».
export const AccountDetails = ({ email, methods, onSignOut, onDelete }: AccountDetailsProps) => {
  const { t } = useTranslation();

  return (
    <View>
      {email && <ListItem title={t('settings.account.email')} subtitle={email} />}
      {methods.length > 0 && (
        <ListItem title={t('settings.account.methods')} subtitle={methods} hasDivider={!!email} />
      )}
      <ListItem
        title={t('settings.account.signOut')}
        onPress={onSignOut}
        isDanger
        hasDivider={Boolean(email) || methods.length > 0}
        testID="settings-sign-out"
      />
      <ListItem
        title={t('settings.deleteAccount.row')}
        onPress={onDelete}
        isDanger
        hasDivider
        testID="settings-delete-account"
      />
    </View>
  );
};
