import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import {
  BIO_MAX,
  canSaveProfile,
  changedProfileFields,
  NAME_MAX,
  type ProfileText,
} from '~/domain/people/profile';
import { useUpdateProfile } from '~/shared/api/mutations/people';
import { useProfile } from '~/shared/api/queries/people';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { usePressed } from '~/shared/hooks/usePressed';
import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import { pickPhoto, type PhotoSource } from '~/shared/services/photo';
import { useToastStore } from '~/shared/store/toast';
import { Avatar } from '~/shared/ui/components/Avatar';
import { Button } from '~/shared/ui/components/Button';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Icon } from '~/shared/ui/icons/Icon';
import { PersonAvatar } from '~/widgets/PersonAvatar';
import { PhotoPickSheet } from '~/widgets/PhotoPickSheet';

import styles from './styles';

// I1 · «Редагувати» (docs/06-interactions/I-people.md): avatar from the camera or the gallery, name
// up to 40, about me up to 160. «Зберегти» saves and goes back to the profile.
export const ProfileEditScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const runOnline = useOnlineAction();
  const profile = useProfile('me');
  const update = useUpdateProfile();
  const showToast = useToastStore(state => state.show);

  const saved: ProfileText = { name: profile.data?.name ?? '', bio: profile.data?.bio ?? '' };
  // `null` until the person types: the fields follow the profile as it loads.
  const [draft, setDraft] = useState<ProfileText | null>(null);
  // A new photo on the device, `null` once removed, `undefined` while unchanged.
  const [avatarUri, setAvatarUri] = useState<string | null | undefined>(undefined);
  const [isPhotoSheetOpen, setIsPhotoSheetOpen] = useState(false);
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isPressed });

  const text = draft ?? saved;
  const currentAvatarPath = profile.data?.avatarPath ?? null;
  const hasPhoto = avatarUri === undefined ? currentAvatarPath !== null : avatarUri !== null;

  const edit = (patch: Partial<ProfileText>) => setDraft({ ...text, ...patch });

  const handlePick = async (source: PhotoSource) => {
    setIsPhotoSheetOpen(false);
    try {
      const photo = await pickPhoto(source, { isSquare: true });
      if (photo) setAvatarUri(photo.uri);
    } catch (error) {
      reportError(error, 'profileEdit.pickPhoto');
    }
  };

  const handleRemovePhoto = () => {
    setIsPhotoSheetOpen(false);
    setAvatarUri(null);
  };

  const save = () => {
    const changed = changedProfileFields(saved, text, avatarUri !== undefined);
    if (changed.length === 0) {
      router.back();
      return;
    }
    runOnline('profile', () => {
      update.mutate(
        { text, avatarUri, currentAvatarPath },
        {
          onSuccess: () => {
            track('profile_updated', { changed_fields: changed });
            router.back();
          },
          onError: error => {
            reportError(error, 'profileEdit.save');
            showToast(t('profileEdit.failed'));
          },
        },
      );
    });
  };

  const name = text.name.trim() || t('people.noName');

  return (
    <Screen lined hasTopInset hasBottomInset testID="screen-I1-edit">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={() => router.back()}
          testID="profile-edit-back"
        />
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
            {t('profileEdit.title')}
          </StyledText>
        </View>
        <View style={styles.headerSpacer} />
      </View>
      <FormScroll>
        <View style={styles.content}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.a11y.editAvatar')}
            onPress={() => setIsPhotoSheetOpen(true)}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            style={variantStyles.avatar}
            testID="profile-edit-avatar"
          >
            <View>
              {avatarUri === undefined ? (
                <PersonAvatar name={name} avatarPath={currentAvatarPath} size="lg" />
              ) : (
                <Avatar name={name} imageUri={avatarUri ?? undefined} size="lg" />
              )}
              {/* «+»: a new photo (08.12.2026). */}
              <View style={styles.badge}>
                <Icon name="plus" size={theme.metrics.iconButtonSmGlyph} intent="onAccent" />
              </View>
            </View>
          </Pressable>
          <TextInputField
            label={t('profileEdit.name')}
            placeholder={t('profileEdit.namePlaceholder')}
            value={text.name}
            onChangeText={value => edit({ name: value })}
            maxLength={NAME_MAX}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            testID="profile-edit-name"
          />
          <TextInputField
            label={t('profileEdit.bio')}
            placeholder={t('profileEdit.bioPlaceholder')}
            value={text.bio}
            onChangeText={value => edit({ bio: value })}
            maxLength={BIO_MAX}
            isMultiline
            testID="profile-edit-bio"
          />
        </View>
      </FormScroll>
      <View style={styles.footer}>
        <Button
          label={t('profileEdit.save')}
          onPress={save}
          isDisabled={!profile.data || !canSaveProfile(text)}
          isLoading={update.isPending}
          testID="profile-edit-save"
        />
      </View>
      <PhotoPickSheet
        isOpen={isPhotoSheetOpen}
        hasPhoto={hasPhoto}
        onPick={source => void handlePick(source)}
        onRemove={handleRemovePhoto}
        onDismiss={() => setIsPhotoSheetOpen(false)}
      />
    </Screen>
  );
};
