import { AppToast } from './sections/AppToast';
import { AuthGate } from './sections/AuthGate';
import { NotificationsPrimer } from './sections/NotificationsPrimer';
import { PdfImport } from './sections/PdfImport';
import { RecipeCreate } from './sections/RecipeCreate';
import { Report } from './sections/Report';

// Sheets any screen can open through a hook, rendered once under the root stack:
// A4 before a public action (`useAuthGate`), A5 before a cooking start (`useNotificationsPrimer`),
// E1 «Як додати» from Home and the book (`useRecipeCreateStore`), its PDF import that goes on in
// the background (`usePdfImportStore`), I6 «Скарга» (`useReportStore`), and the app-wide toast
// (`useToastStore`).
export const RootSheets = () => (
  <>
    <AuthGate />
    <NotificationsPrimer />
    <RecipeCreate />
    <PdfImport />
    <Report />
    <AppToast />
  </>
);
