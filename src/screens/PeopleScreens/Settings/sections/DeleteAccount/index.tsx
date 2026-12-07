import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { DeleteAccountProps } from './types';

// I5 · «Видалити акаунт»: what goes, and «Видалити назавжди», active only once the confirmation
// word is typed (assumption: the word, not a password).
export const DeleteAccount = ({ onConfirm, isBusy }: DeleteAccountProps) => {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');
  const word = t('settings.deleteAccount.word');
  const isConfirmed = typed.trim().toLocaleUpperCase() === word.toLocaleUpperCase();

  return (
    <View style={styles.content}>
      <StyledText variant="body">{t('settings.deleteAccount.body')}</StyledText>
      <TextInputField
        label={t('settings.deleteAccount.confirmHint', { word })}
        placeholder={word}
        value={typed}
        onChangeText={setTyped}
        autoCapitalize="characters"
        autoCorrect={false}
        testID="settings-delete-word"
      />
      <Button
        label={t('settings.deleteAccount.confirm')}
        variant="danger"
        onPress={onConfirm}
        isDisabled={!isConfirmed}
        isLoading={isBusy}
        testID="settings-delete-confirm"
      />
    </View>
  );
};
