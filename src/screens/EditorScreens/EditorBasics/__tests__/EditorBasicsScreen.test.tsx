import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { emptyDraft, type RecipeDraft } from '~/domain/recipe/draft';
import { EditorBasicsScreen } from '~/screens/EditorScreens/EditorBasics';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { pickPhoto } from '~/shared/services/photo';
import { useAuthStore } from '~/shared/store/auth';
import { useDraftsStore } from '~/shared/store/drafts';
import { flushDelayedWrites } from '~/shared/store/persist';

const mockRouter = { push: jest.fn(), back: jest.fn(), dismiss: jest.fn() };
// E7 «Редагувати» opens the editor with `from=review`.
let mockParams: { id: string; from?: string } = { id: 'd1' };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/services/photo', () => ({
  ...jest.requireActual('~/shared/services/photo'),
  pickPhoto: jest.fn(),
}));

const DRAFT: RecipeDraft = emptyDraft({
  id: 'd1',
  method: 'manual',
  now: 1,
  visibility: 'public',
  locale: 'uk',
});

const draft = () => useDraftsStore.getState().byId.d1;

describe('EditorBasicsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  // The draft is written to the device a second after a change; tests write it at once.
  afterEach(flushDelayedWrites);

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: 'd1' };
    useDraftsStore.setState({ byId: { d1: DRAFT } });
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
  });

  it('E2 · «Далі» asks for a title, then opens E3', async () => {
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-next'));
    expect(screen.getByText('Дай рецепту назву')).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('editor-title'), 'Сирники');
    await fireEvent.press(screen.getByTestId('editor-next'));

    expect(draft()).toMatchObject({ title: 'Сирники', step: 'ingredients' });
    expect(track).toHaveBeenCalledWith('editor_step_completed', { step: 'basics' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/editor/[id]/ingredients',
      params: { id: 'd1' },
    });
  });

  it('E2 · servings stay between 1 and 24', async () => {
    useDraftsStore.setState({ byId: { d1: { ...DRAFT, servings: 1 } } });
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByLabelText('Менше'));
    expect(draft()?.servings).toBe(1);
    await fireEvent.press(screen.getByLabelText('Більше'));
    expect(draft()?.servings).toBe(2);
  });

  it('E2 · «Бачать усі» switches the visibility and reports it', async () => {
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-visibility'));

    expect(draft()?.visibility).toBe('private');
    expect(track).toHaveBeenCalledWith('editor_visibility_changed', { visibility: 'private' });
    expect(screen.getByText('Рецепт бачиш лише ти')).toBeTruthy();
  });

  it('E2 · a guest cannot publish', async () => {
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
    await render(<EditorBasicsScreen />);

    expect(screen.getByText('Увійди, щоб публікувати')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('editor-visibility'));
    expect(draft()?.visibility).toBe('public');
    expect(track).not.toHaveBeenCalledWith('editor_visibility_changed', expect.anything());
  });

  it('E2 · «Додати фото» crops a gallery photo to 4:3 and makes it the cover', async () => {
    jest.mocked(pickPhoto).mockResolvedValueOnce({ uri: 'file:///cover.jpg' });
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-add-photo'));
    await act(async () => {
      fireEvent.press(screen.getByTestId('photo-pick-library'));
    });

    expect(pickPhoto).toHaveBeenCalledWith('library', { isCropped: true, isForSync: true });
    expect(draft()?.coverPhoto).toBe('file:///cover.jpg');
    expect(track).toHaveBeenCalledWith('editor_photo_added', { media_source: 'gallery' });
  });

  it('E2 · «×» → «Видалити чернетку» on a blank draft deletes it without asking', async () => {
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-close'));
    await fireEvent.press(screen.getByTestId('editor-close-delete'));

    expect(screen.queryByTestId('editor-close-confirm')).toBeNull();
    expect(track).toHaveBeenCalledWith('editor_closed', { step: 'basics', choice: 'discard' });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(1);
    expect(draft()).toBeUndefined();
  });

  it("E2 · the close sheet's «×» goes back to writing", async () => {
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-close'));
    expect(screen.queryByText('Продовжити')).toBeNull();
    await fireEvent.press(screen.getByTestId('sheet_editor_close-close'));

    expect(track).toHaveBeenCalledWith('editor_closed', { step: 'basics', choice: 'continue' });
    expect(mockRouter.dismiss).not.toHaveBeenCalled();
    expect(draft()).toBeDefined();
  });

  it('E2 · «×» → «Видалити чернетку» asks first, then deletes the draft and leaves', async () => {
    useDraftsStore.setState({ byId: { d1: { ...DRAFT, title: 'Борщ' } } });
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-close'));
    await fireEvent.press(screen.getByTestId('editor-close-delete'));
    expect(draft()).toBeDefined();
    await fireEvent.press(screen.getByTestId('editor-close-confirm'));

    expect(track).toHaveBeenCalledWith('editor_closed', { step: 'basics', choice: 'discard' });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(1);
    expect(draft()).toBeUndefined();
  });

  it('E2 · opened from E7: «Назад» returns to the review, leaving closes both screens', async () => {
    mockParams = { id: 'd1', from: 'review' };
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-back'));
    expect(mockRouter.back).toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('editor-close'));
    await fireEvent.press(screen.getByTestId('editor-close-save'));
    expect(mockRouter.dismiss).toHaveBeenCalledWith(2);
  });

  it('E2 · «Зберегти чернетку й вийти» keeps the draft', async () => {
    await render(<EditorBasicsScreen />);

    await fireEvent.press(screen.getByTestId('editor-close'));
    await fireEvent.press(screen.getByTestId('editor-close-save'));

    expect(track).toHaveBeenCalledWith('editor_closed', { step: 'basics', choice: 'save' });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(1);
    expect(draft()).toBeDefined();
  });

  it('E2 · «Категорія» picks one dish type and keeps the other tags', async () => {
    useDraftsStore.setState({ byId: { d1: { ...DRAFT, tags: ['quick', 'soup'] } } });
    await render(<EditorBasicsScreen />);

    expect(screen.getByTestId('editor-category')).toHaveTextContent(/Суп/);
    await fireEvent.press(screen.getByTestId('editor-category'));
    await fireEvent.press(await screen.findByTestId('category-dinner'));

    expect(track).toHaveBeenCalledWith('editor_category_set', { category: 'dinner' });
    expect(draft()?.tags).toEqual(['quick', 'dinner']);
    expect(screen.getByTestId('editor-category')).toHaveTextContent(/Вечеря/);
  });
});
