import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';

import { type AiJob, isJobStale, PDF_JOB_POLL_MS } from '~/domain/ai/pdfJob';
import type { RecipeLocale } from '~/domain/recipe/types';
import {
  AiError,
  type AiFailure,
  deleteAiJob,
  fetchAiJob,
  startPdfLayout,
  startPdfRead,
} from '~/shared/api/ai';
import { useNewRecipeVisibility } from '~/shared/hooks/useNewRecipeVisibility';
import { usePaywallGate } from '~/shared/hooks/usePaywallGate';
import { track } from '~/shared/services/analytics';
import { startPdfDraft } from '~/shared/services/book';
import { readFileBase64 } from '~/shared/services/files';
import { type PdfSource, usePdfImportStore } from '~/shared/store/pdfImport';
import { useToastStore } from '~/shared/store/toast';

const codeOf = (error: unknown): AiFailure =>
  error instanceof AiError ? error.code : 'unavailable';

// E1 «З PDF-файлу» in the background (docs/06-interactions/E-create.md; owner decision
// 11.12.2026). Hands the work in `usePdfImportStore` to the server, watches the job while the app
// is open and again whenever it comes back to the foreground, and turns its end into drafts, the
// list of recipes to tick, or a toast. Mounted once, under the root stack.
export const usePdfJob = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const visibility = useNewRecipeVisibility();
  const { openPaywall } = usePaywallGate();
  const showToast = useToastStore(state => state.show);
  const job = usePdfImportStore(state => state.job);
  const isStartingRef = useRef(false);

  const fail = (reason: AiFailure, source: PdfSource | null) => {
    track('recipe_pdf_failed', { reason });
    usePdfImportStore.getState().finish(null);
    if (reason === 'subscription_required') {
      openPaywall('ai_feature');
      return;
    }
    if (reason === 'limit_reached') showToast(t('ai.limitReached'));
    else if (reason === 'no_text') showToast(t('editor.create.pdfNoText'));
    else if (reason === 'offline') showToast(t('editor.create.pdfOffline'));
    else
      showToast(
        t('editor.create.pdfFailed'),
        source
          ? {
              label: t('generate.retry'),
              onPress: () => usePdfImportStore.getState().start(source),
            }
          : undefined,
      );
  };

  // The job's end: the row is no longer needed once the result is on the device.
  const settle = (jobId: string, found: AiJob | null) => {
    const source = usePdfImportStore.getState().job?.source ?? null;
    if (!found) {
      fail('unavailable', source);
      return;
    }
    if (found.status === 'running') {
      if (!isJobStale(found, Date.now())) return;
      deleteAiJob(jobId);
      fail('unavailable', source);
      return;
    }
    deleteAiJob(jobId);
    if (found.status === 'failed') {
      fail(found.error, source);
      return;
    }
    const { result } = found;
    if (source?.kind === 'read') {
      track('recipe_pdf_read', {
        recipes_count: result.stage === 'found' ? result.recipes.length : 1,
      });
    }
    if (result.stage === 'found') {
      usePdfImportStore.getState().finish({ kind: 'found', recipes: result.recipes });
      return;
    }
    const drafts = result.recipes.map(({ recipe, uncertain }) => {
      const draft = startPdfDraft({ recipe, marks: uncertain, visibility, now: Date.now() });
      // What E7 shows, after the doubts about hands-on steps' time are dropped.
      track('recipe_pdf_imported', { uncertain_count: draft.review?.marks.length ?? 0 });
      return draft;
    });
    if (result.limited > 0) track('recipe_pdf_failed', { reason: 'limit_reached' });
    else if (result.failed > 0) track('recipe_pdf_failed', { reason: 'unavailable' });
    usePdfImportStore.getState().finish({
      kind: 'ready',
      draftIds: drafts.map(draft => draft.id),
      titles: drafts.map(draft => draft.title),
      failed: result.failed,
      limited: result.limited,
    });
  };

  // New work: the file or the ticked recipes go to the server, which answers with a job id.
  useEffect(() => {
    if (!job || job.jobId || isStartingRef.current) return;
    isStartingRef.current = true;
    const { source } = job;
    void (async () => {
      try {
        const { jobId } =
          source.kind === 'read'
            ? await startPdfRead({ locale, pdf: await readFileBase64(source.uri) })
            : await startPdfLayout({ locale, recipes: source.recipes });
        usePdfImportStore.getState().accept(jobId);
      } catch (error) {
        fail(codeOf(error), source);
      } finally {
        isStartingRef.current = false;
      }
    })();
    // `fail` and `locale` are read when the work starts; only a new job starts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job]);

  // A job on the server: looked at now, every few seconds while the app is open, and at once
  // when it comes back to the foreground.
  const jobId = job?.jobId ?? null;
  useEffect(() => {
    if (!jobId) return;
    let isActive = true;
    let isChecking = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      if (isChecking) return;
      isChecking = true;
      try {
        const found = await fetchAiJob(jobId);
        if (isActive) settle(jobId, found);
      } catch {
        // Offline: the job goes on; the next look tells.
      } finally {
        isChecking = false;
      }
      const isStillRunning = usePdfImportStore.getState().job?.jobId === jobId;
      if (isActive && isStillRunning && AppState.currentState === 'active') {
        timer = setTimeout(() => void check(), PDF_JOB_POLL_MS);
      }
    };
    void check();
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      clearTimeout(timer);
      void check();
    });
    return () => {
      isActive = false;
      clearTimeout(timer);
      subscription.remove();
    };
    // `settle` reads the store at the time of the answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);
};
