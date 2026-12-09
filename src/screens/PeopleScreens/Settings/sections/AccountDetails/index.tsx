import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListItem } from '~/shared/ui/components/ListItem';

import type { AccountDetailsProps } from './types';

// I5 · «Акаунт»: email, linked sign-ins, «Вийти» and «Видалити акаунт». A guest has no sign-ins
// to show, only the way to sign in and «Видалити мої дані»: what they made on this device and on
// the server goes the same way an account does.
export const AccountDetails = ({
  email,
  methods,
  isGuest = false,
  onSignIn,
  onSignOut,
  onDelete,
}: AccountDetailsProps) => {
  const { t } = useTranslation();

  if (isGuest) {
    return (
      <View>
        <ListItem title={t('profile.guest.signIn')} onPress={onSignIn} testID="settings-sign-in" />
        <ListItem
          title={t('settings.deleteData.row')}
          onPress={onDelete}
          isDanger
          hasDivider
          testID="settings-delete-account"
        />
      </View>
    );
  }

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
