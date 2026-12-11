// E1 «З PDF-файлу» in the background (owner decision 11.12.2026): what the sheet shows.
// - waiting: the server reads the file or lays out `count` recipes; only «Продовжити у фоні»
//   closes it;
// - found: several recipes are in the file; tick up to `max`, then «Додати K»;
// - ready: the recipes became drafts; `failed` could not be laid out, `limited` were left out
//   because the day's limit ran out.
export type PdfImportView =
  | { kind: 'waiting'; stage: 'reading' | 'laying'; count: number }
  | { kind: 'found'; titles: string[]; picked: ReadonlySet<number>; max: number }
  | { kind: 'ready'; titles: string[]; failed: number; limited: number };

export interface PdfImportSheetProps {
  isOpen: boolean;
  view: PdfImportView;
  onBackground: () => void;
  onToggle: (index: number) => void;
  onConfirm: () => void;
  onOpen: () => void;
  // «Пізніше», «×», a swipe down or a scrim tap on «found» and «ready».
  onDismiss: () => void;
}
