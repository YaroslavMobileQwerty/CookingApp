import * as DocumentPicker from 'expo-document-picker';
import { useTranslation } from 'react-i18next';

import { MAX_PDF_BYTES, MAX_PDF_MEGABYTES } from '~/domain/ai/importPdf';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { track } from '~/shared/services/analytics';
import { isSubscriberNow } from '~/shared/services/purchases';
import { usePdfImportStore } from '~/shared/store/pdfImport';
import { useToastStore } from '~/shared/store/toast';

// E1 · «З PDF-файлу» (docs/06-interactions/E-create.md; owner decisions 11.12.2026): an AI
// feature. A subscriber picks a PDF up to 20 MB; E1 closes and the server's work goes on in the
// `sheet_pdf_import` sheet, which «Продовжити у фоні» sends to the background (`PdfImport` in
// `RootSheets`). One file at a time: while one is read, the row shows that sheet again.
export const usePdfImport = (close: () => void) => {
  const { t } = useTranslation();
  const { openPaywall } = usePaywallGate();
  const showToast = useToastStore(state => state.show);

  const pick = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
      multiple: false,
    });
    const file = result.canceled ? undefined : result.assets[0];
    if (!file) return;
    if ((file.size ?? 0) > MAX_PDF_BYTES) {
      track('recipe_pdf_failed', { reason: 'too_large' });
      showToast(t('editor.create.pdfTooLarge', { size: MAX_PDF_MEGABYTES }));
      return;
    }
    close();
    usePdfImportStore.getState().start({ kind: 'read', uri: file.uri });
  };

  const start = () => {
    const { job, watch } = usePdfImportStore.getState();
    if (job) {
      close();
      watch();
      return;
    }
    if (isSubscriberNow()) {
      void pick();
      return;
    }
    // The sheet would cover the paywall; after a purchase the picker opens.
    close();
    openPaywall('ai_feature', () => void pick());
  };

  return { start };
};
