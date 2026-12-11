import { act, renderHook } from '@testing-library/react-native';

import { recipe, step } from '~/domain/recipe/__tests__/fixtures';
import type { AiJob } from '~/domain/ai/pdfJob';
import { AiError, deleteAiJob, fetchAiJob, startPdfLayout, startPdfRead } from '~/shared/api/ai';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDraftsStore } from '~/shared/store/drafts';
import { usePdfImportStore } from '~/shared/store/pdfImport';
import { useToastStore } from '~/shared/store/toast';

import { usePdfJob } from '~/screens/Navigation/RootSheets/sections/PdfImport/hooks/usePdfJob';

const mockOpenPaywall = jest.fn();

jest.mock('~/shared/api/ai', () => {
  const actual = jest.requireActual('~/shared/api/ai');
  return {
    ...actual,
    startPdfRead: jest.fn(),
    startPdfLayout: jest.fn(),
    fetchAiJob: jest.fn(),
    deleteAiJob: jest.fn(),
  };
});
jest.mock('~/shared/services/files', () => ({ readFileBase64: jest.fn(async () => 'JVBERi0=') }));
jest.mock('~/shared/hooks/usePaywallGate', () => ({
  usePaywallGate: () => ({ openPaywall: mockOpenPaywall }),
}));
jest.mock('~/shared/hooks/useNewRecipeVisibility', () => ({
  useNewRecipeVisibility: () => 'private',
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const JOB = 'a3f1c2d4-5b6e-4f70-8a91-b2c3d4e5f607';
const OMELETTE = { title: 'Омлет', text: 'Омлет\nЯйця 3 шт\nЗбити й смажити 5 хв' };
const BUCKWHEAT = { title: 'Гречка', text: 'Гречка\nГречка 200 г\nВарити 15 хв' };

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const done = (result: Extract<AiJob, { status: 'done' }>['result']): AiJob => ({
  id: JOB,
  status: 'done',
  createdAt: Date.now(),
  result,
});

const run = async () => {
  const hook = await renderHook(() => usePdfJob());
  await act(async () => {
    await flush();
    await flush();
  });
  return hook;
};

describe('usePdfJob', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useDraftsStore.setState({ byId: {} });
    useToastStore.setState({ message: null, action: null });
    usePdfImportStore.setState({ job: null, outcome: null, isWatching: false });
    jest.mocked(startPdfRead).mockResolvedValue({ jobId: JOB });
    jest.mocked(startPdfLayout).mockResolvedValue({ jobId: JOB });
  });

  it('sends the file to the server and keeps the job it answers with', async () => {
    jest
      .mocked(fetchAiJob)
      .mockResolvedValue({ id: JOB, status: 'running', createdAt: Date.now() });
    usePdfImportStore.getState().start({ kind: 'read', uri: 'file:///book.pdf' });
    await run();

    expect(startPdfRead).toHaveBeenCalledWith({ locale: 'uk', pdf: 'JVBERi0=' });
    expect(usePdfImportStore.getState().job?.jobId).toBe(JOB);
    expect(fetchAiJob).toHaveBeenCalledWith(JOB);
  });

  it('several recipes found: the list to tick waits, the row is deleted', async () => {
    jest
      .mocked(fetchAiJob)
      .mockResolvedValue(done({ stage: 'found', recipes: [OMELETTE, BUCKWHEAT] }));
    usePdfImportStore.setState({
      job: { source: { kind: 'read', uri: 'file:///book.pdf' }, jobId: JOB },
    });
    await run();

    expect(usePdfImportStore.getState()).toMatchObject({
      job: null,
      outcome: { kind: 'found', recipes: [OMELETTE, BUCKWHEAT] },
    });
    expect(track).toHaveBeenCalledWith('recipe_pdf_read', { recipes_count: 2 });
    expect(deleteAiJob).toHaveBeenCalledWith(JOB);
  });

  it('laid-out recipes become drafts and «Рецепт готовий» waits for the person', async () => {
    jest.mocked(fetchAiJob).mockResolvedValue(
      done({
        stage: 'laid_out',
        recipes: [{ recipe: recipe('r', [step('s1')], { title: 'Омлет' }), uncertain: [] }],
        failed: 0,
        limited: 0,
      }),
    );
    usePdfImportStore.setState({
      job: { source: { kind: 'layout', recipes: [OMELETTE] }, jobId: JOB },
    });
    await run();

    const [draft] = Object.values(useDraftsStore.getState().byId);
    expect(draft).toMatchObject({ method: 'pdf', title: 'Омлет', review: { source: 'import' } });
    expect(usePdfImportStore.getState().outcome).toEqual({
      kind: 'ready',
      draftIds: [draft?.id],
      titles: ['Омлет'],
      failed: 0,
      limited: 0,
    });
    expect(track).toHaveBeenCalledWith('recipe_pdf_imported', { uncertain_count: 0 });
    expect(track).not.toHaveBeenCalledWith('recipe_pdf_read', expect.anything());
  });

  it('a failed job is a toast with «Спробувати ще» that sends the same work again', async () => {
    jest.mocked(fetchAiJob).mockResolvedValue({
      id: JOB,
      status: 'failed',
      createdAt: Date.now(),
      error: 'unavailable',
    });
    const source = { kind: 'layout' as const, recipes: [OMELETTE] };
    usePdfImportStore.setState({ job: { source, jobId: JOB } });
    const hook = await run();
    // Unmounted first, so the retried work does not start here and spill into the next test.
    await hook.unmount();

    expect(track).toHaveBeenCalledWith('recipe_pdf_failed', { reason: 'unavailable' });
    const toast = useToastStore.getState();
    expect(toast.message).toBe('Не вдалося прочитати PDF');
    expect(usePdfImportStore.getState().job).toBeNull();
    await act(async () => {
      toast.action?.onPress();
    });
    expect(usePdfImportStore.getState().job).toEqual({ source, jobId: null });
  });

  it('a job running for over ten minutes is taken as failed', async () => {
    jest.mocked(fetchAiJob).mockResolvedValue({
      id: JOB,
      status: 'running',
      createdAt: Date.now() - 11 * 60 * 1000,
    });
    usePdfImportStore.setState({
      job: { source: { kind: 'read', uri: 'file:///book.pdf' }, jobId: JOB },
    });
    await run();

    expect(track).toHaveBeenCalledWith('recipe_pdf_failed', { reason: 'unavailable' });
    expect(deleteAiJob).toHaveBeenCalledWith(JOB);
  });

  it('without a subscription the start opens the paywall', async () => {
    jest.mocked(startPdfRead).mockRejectedValue(new AiError('subscription_required'));
    usePdfImportStore.getState().start({ kind: 'read', uri: 'file:///book.pdf' });
    await run();

    expect(mockOpenPaywall).toHaveBeenCalledWith('ai_feature');
    expect(usePdfImportStore.getState()).toMatchObject({ job: null, isWatching: false });
  });

  it('a file with no recipe text says so', async () => {
    jest.mocked(startPdfRead).mockRejectedValue(new AiError('no_text'));
    usePdfImportStore.getState().start({ kind: 'read', uri: 'file:///scan.pdf' });
    await run();

    expect(useToastStore.getState().message).toBe(
      'У файлі не знайшлося тексту рецепта, спробуй інший',
    );
  });
});
