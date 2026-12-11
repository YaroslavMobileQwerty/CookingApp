import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { PdfRecipe } from '~/domain/ai/importPdf';

import { persistOptions } from './persist';

// E1 «З PDF-файлу» in the background (docs/06-interactions/E-create.md; owner decision
// 11.12.2026). One job at a time: the server reads the file or lays out the ticked recipes while
// the person does anything else. The end waits here until the person has seen it, across a restart
// too; `RootSheets` shows it in the `sheet_pdf_import` sheet wherever the person is.

// What the server works on: the file (its copy on the device, so «Спробувати ще» can send it
// again) or the ticked recipes.
export type PdfSource = { kind: 'read'; uri: string } | { kind: 'layout'; recipes: PdfRecipe[] };

export interface PdfJobState {
  source: PdfSource;
  // Null until the server has taken the work.
  jobId: string | null;
}

// The end the person has not seen yet: the recipes to tick, or the drafts made from the file.
export type PdfOutcome =
  | { kind: 'found'; recipes: PdfRecipe[] }
  | { kind: 'ready'; draftIds: string[]; titles: string[]; failed: number; limited: number };

interface PersistedPdfImport {
  job: PdfJobState | null;
  outcome: PdfOutcome | null;
}

interface PdfImportState extends PersistedPdfImport {
  // The waiting sheet is on screen; «Продовжити у фоні» hides it while the job goes on.
  isWatching: boolean;
  start: (source: PdfSource) => void;
  accept: (jobId: string) => void;
  watch: () => void;
  sendToBackground: () => void;
  // The job is over: what the person is shown next, or nothing (a failure is a toast).
  finish: (outcome: PdfOutcome | null) => void;
  dismissOutcome: () => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedPdfImport =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'job' in persisted
    ? (persisted as PersistedPdfImport)
    : { job: null, outcome: null };

export const usePdfImportStore = create<PdfImportState>()(
  persist(
    set => ({
      job: null,
      outcome: null,
      isWatching: false,
      start: source => set({ job: { source, jobId: null }, isWatching: true, outcome: null }),
      accept: jobId => set(state => (state.job ? { job: { ...state.job, jobId } } : {})),
      watch: () => set(state => (state.job ? { isWatching: true } : {})),
      sendToBackground: () => set({ isWatching: false }),
      finish: outcome => set({ job: null, isWatching: false, outcome }),
      dismissOutcome: () => set({ outcome: null }),
    }),
    persistOptions<PdfImportState, PersistedPdfImport>({
      name: 'pdfImport',
      version: VERSION,
      migrate,
      // A job the server never took is dropped: it would not be picked up after a restart.
      partialize: ({ job, outcome }) => ({ job: job?.jobId ? job : null, outcome }),
    }),
  ),
);
