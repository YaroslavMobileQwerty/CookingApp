import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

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
import { shareRecipe } from '~/shared/services/share';
import { requestStoreReview } from '~/shared/services/storeReview';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { historyEntryId, useHistoryStore } from '~/shared/store/history';
import { useNotesStore } from '~/shared/store/notes';
import { useStoreReviewStore } from '~/shared/store/storeReview';
import { useSubscriptionStore } from '~/shared/store/subscription';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { Screen } from '~/shared/ui/components/Screen';
import { CookingNoteSheet } from '~/widgets/CookingNoteSheet';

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
  // Notes written on this screen, shown in place of the placeholder.
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [noteFor, setNoteFor] = useState<string | null>(null);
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
    addNote(recipeId, text, Date.now());
    setNotes(current => ({ ...current, [recipeId]: text }));
    setNoteFor(null);
    did.current.note = true;
    track('cooking_note_added', { recipe_id: recipeId, source: 'finish', length: text.length });
  };

  const handleShare = (recipeId: string, title: string) => {
    did.current.share = true;
    track('recipe_shared', { recipe_id: recipeId, source: 'finish' });
    void shareRecipe({ title, recipeId });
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

  const noteDish = dishes.find(dish => dish.recipeId === noteFor);

  return (
    <Screen hasTopInset hasBottomInset testID="screen-F7">
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <FinishHeader summary={summary} />
        {dishes.map(dish => {
          const entry = entryOf(dish.recipeId);
          return (
            <DishFinishBlock
              key={dish.recipeId}
              recipeId={dish.recipeId}
              title={isMultiDish ? dish.title : undefined}
              ink={dish.ink}
              rating={entry?.rating}
              photo={entry?.photo}
              note={notes[dish.recipeId]}
              onRate={rating => handleRate(dish.recipeId, rating)}
              onPhoto={() => openPhoto(dish.recipeId)}
              onNote={() => setNoteFor(dish.recipeId)}
              onShare={() => handleShare(dish.recipeId, dish.title)}
            />
          );
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Button label={t('cooking.finish.done')} onPress={handleDone} testID="finish-done" />
      </View>
      <CookingNoteSheet
        isOpen={noteDish !== undefined}
        dishes={noteDish ? [noteDish] : []}
        initialRecipeId={noteDish?.recipeId ?? ''}
        onSave={handleSaveNote}
        onDismiss={() => setNoteFor(null)}
      />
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
