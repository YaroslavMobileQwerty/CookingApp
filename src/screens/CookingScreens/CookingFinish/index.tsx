import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { finishedCookings } from '~/domain/book/history';
import { dishInk } from '~/domain/cooking/view';
import { isServerId } from '~/domain/moderation/reports';
import { shouldAskForReview } from '~/domain/storeReview/ask';
import { usePostCookedPhoto } from '~/shared/api/mutations/comments';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { track } from '~/shared/services/analytics';
import { attachCookedPhoto, rateCooking } from '~/shared/services/history';
import { type PhotoSource, pickPhoto } from '~/shared/services/photo';
import { isSubscriberNow } from '~/shared/services/purchases';
import { capturePostcard, shareCookedResult } from '~/shared/services/share';
import { requestStoreReview } from '~/shared/services/storeReview';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { historyEntryId, useHistoryStore } from '~/shared/store/history';
import { useNotesStore } from '~/shared/store/notes';
import { useStoreReviewStore } from '~/shared/store/storeReview';
import { useSubscriptionStore } from '~/shared/store/subscription';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { Screen } from '~/shared/ui/components/Screen';
import { fadeIn, fadeOut } from '~/shared/ui/motion';

import { DishFinishBlock } from './sections/DishFinishBlock';
import { FinishHeader } from './sections/FinishHeader';
import { CookedPhotoSheet } from './sheets/CookedPhotoSheet';
import styles from './styles';

const now = () => Date.now();

interface PhotoDraft {
  recipeId: string;
  uri?: string;
}

// F7 · Фініш (docs/06-interactions/F-cooking.md): everything is optional, one «Готово». The
// session is already closed and written to the history by F2.
export const CookingFinishScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { openPaywall } = usePaywallGate();
  const format = useCookingFormat();
  const requireAccount = useAuthGate();
  const postCookedPhoto = usePostCookedPhoto();
  const showToast = useToastStore(state => state.show);
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const session = useCookingSessionStore(state => state.session);
  const recipes = useCookingSessionStore(state => state.recipes);
  const entries = useHistoryStore(state => state.entries);
  const addNote = useNotesStore(state => state.addNote);
  const notesByRecipe = useNotesStore(state => state.byRecipe);
  // The dish whose note field is open: its postcard folds over the field, the rest steps aside.
  const [noteFor, setNoteFor] = useState<string | null>(null);
  // The postcards, to draw into a picture for «Поділитись».
  const cards = useRef<Record<string, ComponentRef<typeof View> | null>>({});
  const [photo, setPhoto] = useState<PhotoDraft | null>(null);
  // A new key per opening, so the caption starts empty.
  const [photoKey, setPhotoKey] = useState(0);
  const did = useRef({ rate: false, photo: false, note: false, share: false });

  const closed =
    session && session.id === sessionId && session.status !== 'active' ? session : null;

  if (!closed) {
    return (
      <Screen hasTopInset hasBottomInset testID="screen-F7">
        <EmptyState
          testID="finish-missing"
          icon="clock"
          title={t('cooking.missing')}
          action={{ label: t('cooking.toHome'), onPress: () => router.replace('/') }}
        />
      </Screen>
    );
  }

  const dishes = closed.recipes.map((item, index) => ({
    recipeId: item.recipeId,
    title: recipes[item.recipeId]?.title ?? '',
    ink: dishInk(index),
  }));
  const isMultiDish = dishes.length > 1;
  const elapsedSec = Math.round(((closed.endedAt ?? closed.startedAt) - closed.startedAt) / 1000);
  const summary = t('cooking.finish.summary', {
    title: dishes.map(dish => dish.title).join(', '),
    time: format.duration(elapsedSec),
  });
  // F7 · under the postcard: the notes of this cooking, written on F2 («Дописати нотатку») or here.
  const notesOf = (recipeId: string) =>
    (notesByRecipe[recipeId] ?? [])
      .filter(
        note =>
          note.at >= closed.startedAt && (note.source === 'cooking' || note.source === 'finish'),
      )
      .map(note => note.text);
  const entryOf = (recipeId: string) =>
    entries.find(entry => entry.id === historyEntryId(closed.id, recipeId));

  // F7 · «Зірки оцінки»: saved at once; a second tap changes it.
  const handleRate = (recipeId: string, rating: number) => {
    rateCooking(historyEntryId(closed.id, recipeId), rating, now());
    did.current.rate = true;
    track('recipe_rated', { recipe_id: recipeId, rating, source: 'finish' });
  };

  const openPhoto = (recipeId: string) => {
    setPhotoKey(key => key + 1);
    setPhoto({ recipeId });
  };

  const handlePickSource = async (source: PhotoSource) => {
    if (!photo) return;
    // The photo syncs with the history entry: keep a copy until it is uploaded.
    const picked = await pickPhoto(source, { isForSync: true });
    if (picked) setPhoto({ recipeId: photo.recipeId, uri: picked.uri });
  };

  // F7 · «Сфотографувати страву»: «Показати всім» asks a guest to sign in (A4) first. The photo
  // stays in the history at once; a public photo of a recipe on the server also goes to D4 in the
  // background. Nothing here waits for it: the end of cooking works without the network.
  const handleSubmitPhoto = ({ caption, isPublic }: { caption: string; isPublic: boolean }) => {
    if (!photo?.uri) return;
    const { recipeId, uri } = photo;
    setPhoto(null);
    const post = () => {
      attachCookedPhoto(historyEntryId(closed.id, recipeId), { uri, caption, isPublic }, now());
      did.current.photo = true;
      if (isPublic && isServerId(recipeId)) {
        postCookedPhoto.mutate(
          { recipeId, photoUri: uri, caption },
          { onError: () => showToast(t('cooking.photo.shareFailed')) },
        );
      }
      track('cooked_photo_posted', {
        recipe_id: recipeId,
        source: 'finish',
        has_caption: caption.length > 0,
      });
    };
    if (isPublic) requireAccount('photo_post', post);
    else post();
  };

  const handleSaveNote = (recipeId: string, text: string) => {
    addNote(recipeId, text, now(), 'finish');
    setNoteFor(null);
    did.current.note = true;
    track('cooking_note_added', { recipe_id: recipeId, source: 'finish', length: text.length });
  };

  // F7 · «Поділитись»: with a photo, the postcard drawn into a picture (the bare photo when it
  // cannot be drawn); without one, the recipe as text. Both with a line about the dish and the
  // store link for the sender's phone.
  const handleShare = async (recipeId: string, title: string) => {
    did.current.share = true;
    track('recipe_shared', { recipe_id: recipeId, source: 'finish' });
    const photoUri = entryOf(recipeId)?.photo?.uri;
    const card = cards.current[recipeId];
    const picture = photoUri && card ? await capturePostcard(card) : null;
    await shareCookedResult({
      message: t('cooking.finish.shareText', { title }),
      photoUri: picture ?? photoUri,
    });
  };

  // F7 · «Готово» with 2, 5 or 10 cookings finished: the store's own rating dialog, unless a
  // dish got three stars or fewer here. Nothing waits for it.
  const askForStoreReview = () => {
    const cookingsCount = finishedCookings(entries);
    const ratings = dishes.flatMap(dish => entryOf(dish.recipeId)?.rating ?? []);
    const { askedCount, markAsked } = useStoreReviewStore.getState();
    if (!shouldAskForReview({ finishedCookings: cookingsCount, askedCount, ratings })) return;
    void requestStoreReview().then(isRequested => {
      if (!isRequested) return;
      markAsked();
      track('store_review_requested', { cookings_count: cookingsCount });
    });
  };

  // F7 · «Готово»: back to the first dish's page. After the first finished cooking, J1 opens
  // once on top of it for someone without a subscription (J1 «Після першого готування»).
  const handleDone = () => {
    track('cooking_finish_closed', {
      did_rate: did.current.rate,
      did_photo: did.current.photo,
      did_note: did.current.note,
      did_share: did.current.share,
    });
    const firstRecipeId = dishes[0]?.recipeId;
    if (firstRecipeId)
      router.dismissTo({ pathname: '/recipe/[id]', params: { id: firstRecipeId } });
    else router.replace('/');
    const { shownOnce, markShown } = useSubscriptionStore.getState();
    if (!shownOnce.includes('first_cooking') && !isSubscriberNow()) {
      markShown('first_cooking');
      openPaywall('first_cooking');
      return;
    }
    askForStoreReview();
  };

  const onlyDish = isMultiDish ? undefined : dishes[0];
  const hasOnlyDishPhoto = Boolean(onlyDish && entryOf(onlyDish.recipeId)?.photo);
  const isComposing = noteFor !== null;

  return (
    <Screen hasTopInset hasBottomInset testID="screen-F7">
      <FormScroll testID="finish-scroll">
        {!isComposing && (
          <Animated.View entering={fadeIn} exiting={fadeOut}>
            <FinishHeader summary={summary} />
          </Animated.View>
        )}
        {dishes
          .filter(dish => !isComposing || dish.recipeId === noteFor)
          .map(dish => {
            const entry = entryOf(dish.recipeId);
            return (
              <DishFinishBlock
                key={dish.recipeId}
                recipeId={dish.recipeId}
                dishTitle={dish.title}
                title={isMultiDish ? dish.title : undefined}
                ink={dish.ink}
                rating={entry?.rating}
                photoUri={entry?.photo?.uri}
                notes={notesOf(dish.recipeId)}
                isComposing={noteFor === dish.recipeId}
                cardRef={view => {
                  cards.current[dish.recipeId] = view;
                }}
                onRate={rating => handleRate(dish.recipeId, rating)}
                onPhoto={() => openPhoto(dish.recipeId)}
                onComposeNote={() => setNoteFor(dish.recipeId)}
                onSaveNote={text => handleSaveNote(dish.recipeId, text)}
                onCancelNote={() => setNoteFor(null)}
                onShare={
                  isMultiDish ? () => void handleShare(dish.recipeId, dish.title) : undefined
                }
              />
            );
          })}
      </FormScroll>
      {!isComposing && (
        <Animated.View entering={fadeIn} exiting={fadeOut} style={styles.footer}>
          {onlyDish && (
            <Button
              label={hasOnlyDishPhoto ? t('cooking.finish.shareCard') : t('cooking.finish.share')}
              icon="share"
              onPress={() => void handleShare(onlyDish.recipeId, onlyDish.title)}
              testID={`finish-share-${onlyDish.recipeId}`}
            />
          )}
          <Button
            label={t('cooking.finish.done')}
            variant={onlyDish ? 'ghost' : 'primary'}
            onPress={handleDone}
            testID="finish-done"
          />
        </Animated.View>
      )}
      <CookedPhotoSheet
        key={photoKey}
        isOpen={photo !== null}
        hasPhoto={Boolean(photo?.uri)}
        onPickSource={source => void handlePickSource(source)}
        onSubmit={handleSubmitPhoto}
        onDismiss={() => setPhoto(null)}
      />
    </Screen>
  );
};
