import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MAX_PDF_PICKS } from '~/domain/ai/importPdf';
import { track } from '~/shared/services/analytics';
import { usePdfImportStore } from '~/shared/store/pdfImport';
import { useToastStore } from '~/shared/store/toast';
import { PdfImportSheet } from '~/widgets/PdfImportSheet';
import type { PdfImportView } from '~/widgets/PdfImportSheet/types';

import { usePdfJob } from './hooks/usePdfJob';

// Cooking (F1–F8) is never interrupted: the end waits until the person leaves it.
const COOKING_PATH = '/cook';

// E1 «З PDF-файлу» in the background: the `sheet_pdf_import` sheet, wherever the person is.
export const PdfImport = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const showToast = useToastStore(state => state.show);
  const { job, outcome, isWatching } = usePdfImportStore();
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [shownOutcome, setShownOutcome] = useState(outcome);
  usePdfJob();

  // Every list of recipes starts with no ticks.
  if (shownOutcome !== outcome) {
    setShownOutcome(outcome);
    setPicked(new Set());
  }

  const isCooking = pathname.startsWith(COOKING_PATH);
  const isWaiting = job !== null && isWatching;
  const isOpen = !isCooking && (isWaiting || outcome !== null);

  const view: PdfImportView =
    isWaiting || !outcome
      ? job?.source.kind === 'layout'
        ? { kind: 'waiting', stage: 'laying', count: job.source.recipes.length }
        : { kind: 'waiting', stage: 'reading', count: 1 }
      : outcome.kind === 'found'
        ? {
            kind: 'found',
            titles: outcome.recipes.map(recipe => recipe.title),
            picked,
            max: MAX_PDF_PICKS,
          }
        : {
            kind: 'ready',
            titles: outcome.titles,
            failed: outcome.failed,
            limited: outcome.limited,
          };

  const handleBackground = () => {
    track('recipe_pdf_backgrounded', {
      stage: job?.source.kind === 'layout' ? 'laying' : 'reading',
    });
    usePdfImportStore.getState().sendToBackground();
  };

  const handleToggle = (index: number) => {
    const next = new Set(picked);
    if (next.has(index)) next.delete(index);
    else if (next.size < MAX_PDF_PICKS) next.add(index);
    setPicked(next);
  };

  const handleConfirm = () => {
    if (outcome?.kind !== 'found') return;
    const chosen = outcome.recipes.filter((_, index) => picked.has(index));
    track('recipe_pdf_picked', {
      picked_count: chosen.length,
      recipes_count: outcome.recipes.length,
    });
    usePdfImportStore.getState().start({ kind: 'layout', recipes: chosen });
  };

  const handleOpen = () => {
    if (outcome?.kind !== 'ready') return;
    track('recipe_pdf_ready_answered', { choice: 'open' });
    usePdfImportStore.getState().dismissOutcome();
    const [first] = outcome.draftIds;
    if (first) router.push({ pathname: '/review/[draftId]', params: { draftId: first } });
    if (outcome.draftIds.length > 1) {
      showToast(t('editor.create.pdfMoreInDrafts', { count: outcome.draftIds.length - 1 }));
    }
  };

  const handleDismiss = () => {
    // The drafts stay in «Чернетки»; a list of recipes nobody ticked is let go.
    if (outcome?.kind === 'ready') track('recipe_pdf_ready_answered', { choice: 'later' });
    usePdfImportStore.getState().dismissOutcome();
  };

  return (
    <PdfImportSheet
      isOpen={isOpen}
      view={view}
      onBackground={handleBackground}
      onToggle={handleToggle}
      onConfirm={handleConfirm}
      onOpen={handleOpen}
      onDismiss={handleDismiss}
    />
  );
};
