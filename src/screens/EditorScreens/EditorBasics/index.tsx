import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import {
  clampServings,
  draftCategory,
  DRAFT_LIMITS,
  type RecipeCategory,
  setDraftCategory,
  isDraftBlank,
} from '~/domain/recipe/draft';
import { useDraft } from '~/shared/hooks/useDraft';
import { track } from '~/shared/services/analytics';
import { discardDraft } from '~/shared/services/book';
import { mediaSource, type PhotoSource, pickPhoto } from '~/shared/services/photo';
import { useAuthStore } from '~/shared/store/auth';
import { Button } from '~/shared/ui/components/Button';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { ListItem } from '~/shared/ui/components/ListItem';
import { Screen } from '~/shared/ui/components/Screen';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Toggle } from '~/shared/ui/components/Toggle';
import { Icon } from '~/shared/ui/icons/Icon';
import { EditorCloseSheet } from '~/widgets/EditorCloseSheet';
import type { EditorCloseChoice } from '~/widgets/EditorCloseSheet/types';
import { EditorHeader } from '~/widgets/EditorHeader';
import { PhotoPickSheet } from '~/widgets/PhotoPickSheet';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import { CategorySheet } from './sheets/CategorySheet';
import styles from './styles';

const STEP = 'basics';
// E2 is the first editor screen: leaving it takes one screen off the stack.
const SCREENS_TO_LEAVE = 1;

// E2 · Редактор: основа (docs/06-interactions/E-create.md).
export const EditorBasicsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  // Opened by E7 «Редагувати», the editor sits on top of the review: leaving closes both.
  const screensToLeave = SCREENS_TO_LEAVE + (from === 'review' ? 1 : 0);
  const { draft, update } = useDraft(id);
  const isGuest = useAuthStore(state => state.user?.isAnonymous !== false);
  const [isTitleMissing, setIsTitleMissing] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [isPickingCategory, setIsPickingCategory] = useState(false);

  if (!draft)
    return (
      <Screen hasTopInset testID="screen-E2">
        {null}
      </Screen>
    );

  const isPublic = draft.visibility === 'public' && !isGuest;

  const changeTitle = (title: string) => {
    if (title.trim().length > 0) setIsTitleMissing(false);
    update(current => ({ ...current, title }));
  };

  const pick = async (source: PhotoSource) => {
    setIsPickingPhoto(false);
    const photo = await pickPhoto(source, { isCropped: true, isForSync: true });
    if (!photo) return;
    update(current => ({ ...current, coverPhoto: photo.uri }));
    track('editor_photo_added', { media_source: mediaSource(source) });
  };

  const removePhoto = () => {
    setIsPickingPhoto(false);
    update(({ coverPhoto: _removed, ...current }) => current);
    track('editor_photo_removed');
  };

  const changeServings = (servings: number) =>
    update(current => ({ ...current, servings: clampServings(servings) }));

  const category = draftCategory(draft);

  const changeCategory = (next: RecipeCategory) => {
    setIsPickingCategory(false);
    update(current => setDraftCategory(current, next));
    track('editor_category_set', { category: next });
  };

  const changeVisibility = (isOn: boolean) => {
    const visibility = isOn ? 'public' : 'private';
    update(current => ({ ...current, visibility }));
    track('editor_visibility_changed', { visibility });
  };

  const handleNext = () => {
    if (draft.title.trim().length === 0) {
      setIsTitleMissing(true);
      return;
    }
    track('editor_step_completed', { step: STEP });
    update(current => ({ ...current, step: 'ingredients' }));
    router.push({ pathname: '/editor/[id]/ingredients', params: { id: draft.id, from } });
  };

  const handleClose = (choice: EditorCloseChoice) => {
    track('editor_closed', { step: STEP, choice });
    setIsClosing(false);
    if (choice === 'continue') return;
    router.dismiss(screensToLeave);
    if (choice === 'discard') discardDraft(draft.id);
  };

  return (
    <Screen hasTopInset hasBottomInset testID="screen-E2">
      <EditorHeader
        step={STEP}
        onClose={() => setIsClosing(true)}
        onBack={from === 'review' ? () => router.back() : undefined}
      />
      <FormScroll testID="editor-basics">
        <View style={styles.form}>
          {/* With a cover the photo spans the width at 4:3 above the fields; without one the
              dashed tile sits beside them (E2, decision 11.12.2026). */}
          {draft.coverPhoto ? (
            <Pressable
              onPress={() => setIsPickingPhoto(true)}
              accessibilityRole="button"
              accessibilityLabel={t('editor.basics.cover')}
              style={styles.cover}
              testID="editor-cover"
            >
              <RecipePhoto path={draft.coverPhoto} accessibilityLabel={t('editor.basics.cover')} />
            </Pressable>
          ) : null}
          <View style={styles.head}>
            {draft.coverPhoto ? null : (
              <Pressable
                onPress={() => setIsPickingPhoto(true)}
                accessibilityRole="button"
                accessibilityLabel={t('editor.basics.addPhoto')}
                style={styles.addPhoto}
                testID="editor-add-photo"
              >
                <Icon name="camera" intent="accent" />
                <StyledText variant="meta" semibold accent isCentered>
                  {t('editor.basics.addPhoto')}
                </StyledText>
              </Pressable>
            )}
            <View style={styles.fields}>
              <TextInputField
                label={t('editor.basics.title')}
                placeholder={t('editor.basics.titlePlaceholder')}
                value={draft.title}
                onChangeText={changeTitle}
                maxLength={DRAFT_LIMITS.title}
                error={isTitleMissing ? t('editor.basics.titleMissing') : undefined}
                isLabelInside
                testID="editor-title"
              />
              <TextInputField
                label={t('editor.basics.description')}
                placeholder={t('editor.basics.descriptionPlaceholder')}
                value={draft.description}
                onChangeText={description => update(current => ({ ...current, description }))}
                maxLength={DRAFT_LIMITS.description}
                isMultiline
                isCompact
                isLabelInside
                testID="editor-description"
              />
            </View>
          </View>
          <View style={styles.settings}>
            <ListItem
              title={t('editor.basics.servings')}
              trailing={
                <Stepper
                  value={String(draft.servings)}
                  onDecrease={() => changeServings(draft.servings - 1)}
                  onIncrease={() => changeServings(draft.servings + 1)}
                  canDecrease={draft.servings > DRAFT_LIMITS.servingsMin}
                  canIncrease={draft.servings < DRAFT_LIMITS.servingsMax}
                  isCompact
                  testID="editor-servings"
                />
              }
            />
            <ListItem
              title={t('editor.basics.category')}
              subtitle={
                category
                  ? t(`editor.basics.categories.${category}`)
                  : t('editor.basics.categoryNone')
              }
              onPress={() => setIsPickingCategory(true)}
              hasDivider
              testID="editor-category"
            />
            <ListItem
              title={t('editor.basics.visibility')}
              hasDivider
              subtitle={
                isGuest
                  ? t('editor.basics.visibilityGuest')
                  : isPublic
                    ? t('editor.basics.visibilityPublic')
                    : t('editor.basics.visibilityPrivate')
              }
              trailing={
                <Toggle
                  isOn={isPublic}
                  onToggle={changeVisibility}
                  isDisabled={isGuest}
                  accessibilityLabel={t('editor.basics.visibility')}
                  testID="editor-visibility"
                />
              }
            />
          </View>
        </View>
      </FormScroll>
      <View style={styles.footer}>
        <Button label={t('editor.next')} onPress={handleNext} testID="editor-next" />
      </View>
      <EditorCloseSheet isOpen={isClosing} isBlank={isDraftBlank(draft)} onChoice={handleClose} />
      <CategorySheet
        isOpen={isPickingCategory}
        selected={category}
        onSelect={changeCategory}
        onDismiss={() => setIsPickingCategory(false)}
      />
      <PhotoPickSheet
        isOpen={isPickingPhoto}
        hasPhoto={Boolean(draft.coverPhoto)}
        onPick={source => void pick(source)}
        onRemove={removePhoto}
        onDismiss={() => setIsPickingPhoto(false)}
      />
    </Screen>
  );
};
