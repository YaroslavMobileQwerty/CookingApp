import { act, renderHook } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';

import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { isSubscriberNow } from '~/shared/services/purchases';
import { usePdfImportStore } from '~/shared/store/pdfImport';
import { useToastStore } from '~/shared/store/toast';

import { usePdfImport } from '~/screens/Navigation/RootSheets/sections/RecipeCreate/hooks/usePdfImport';

const mockOpenPaywall = jest.fn();

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('~/shared/services/purchases', () => ({ isSubscriberNow: jest.fn() }));
jest.mock('~/shared/hooks/usePaywallGate', () => ({
  usePaywallGate: () => ({ openPaywall: mockOpenPaywall }),
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const pickPdf = (size = 1000) =>
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///book.pdf', name: 'book.pdf', size, mimeType: 'application/pdf' }],
  } as DocumentPicker.DocumentPickerResult);

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

const setup = async () => {
  const close = jest.fn();
  const hook = await renderHook(() => usePdfImport(close));
  await act(async () => {
    hook.result.current.start();
    await flush();
  });
  return { close };
};

describe('usePdfImport', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    usePdfImportStore.setState({ job: null, outcome: null, isWatching: false });
    jest.mocked(isSubscriberNow).mockReturnValue(true);
  });

  it('E1 · «З PDF-файлу»: a picked file closes E1 and goes to the background job', async () => {
    pickPdf();
    const { close } = await setup();

    expect(close).toHaveBeenCalled();
    expect(usePdfImportStore.getState()).toMatchObject({
      job: { source: { kind: 'read', uri: 'file:///book.pdf' }, jobId: null },
      isWatching: true,
    });
  });

  it('without a subscription the paywall opens before the picker', async () => {
    jest.mocked(isSubscriberNow).mockReturnValue(false);
    const { close } = await setup();

    expect(close).toHaveBeenCalled();
    expect(mockOpenPaywall).toHaveBeenCalledWith('ai_feature', expect.any(Function));
    expect(DocumentPicker.getDocumentAsync).not.toHaveBeenCalled();
  });

  it('a file over 20 MB is refused on the device and E1 stays', async () => {
    pickPdf(21 * 1024 * 1024);
    const { close } = await setup();

    expect(close).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('recipe_pdf_failed', { reason: 'too_large' });
    expect(useToastStore.getState().message).toBe('Файл більший за 20 МБ, обери менший');
    expect(usePdfImportStore.getState().job).toBeNull();
  });

  it('while a file is in work, the row shows its waiting again instead of a second file', async () => {
    usePdfImportStore.setState({
      job: { source: { kind: 'read', uri: 'file:///a.pdf' }, jobId: 'j1' },
      isWatching: false,
    });
    const { close } = await setup();

    expect(close).toHaveBeenCalled();
    expect(DocumentPicker.getDocumentAsync).not.toHaveBeenCalled();
    expect(usePdfImportStore.getState().isWatching).toBe(true);
  });
});
