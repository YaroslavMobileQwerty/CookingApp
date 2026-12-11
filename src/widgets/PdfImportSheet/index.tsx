import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Checkbox } from '~/shared/ui/components/Checkbox';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';

import styles from './styles';
import type { PdfImportSheetProps, PdfImportView } from './types';

export const PDF_IMPORT_SHEET = 'sheet_pdf_import';

type Waiting = Extract<PdfImportView, { kind: 'waiting' }>;
type Found = Extract<PdfImportView, { kind: 'found' }>;
type Ready = Extract<PdfImportView, { kind: 'ready' }>;

// The server is at work: a simmering pot, as on E6, with what is going on. Only «Продовжити у
// фоні» closes it, so it is never unclear whether the work goes on.
const WaitingView = ({ stage, count, onBackground }: Waiting & { onBackground: () => void }) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const title =
    stage === 'reading'
      ? t('editor.create.pdfWaitReading')
      : count > 1
        ? t('editor.create.pdfWaitLayingMany', { count })
        : t('editor.create.pdfWaitLaying');
  const hint =
    stage === 'reading'
      ? t('editor.create.pdfWaitReadingHint')
      : t('editor.create.pdfWaitLayingHint');
  return (
    <View style={styles.waiting} testID="pdf-import-waiting" accessibilityLiveRegion="polite">
      <ProcessAnimation process="pot" state="running" size={theme.metrics.stepIconGlyph} />
      <StyledText variant="titleMd" accessibilityRole="header" isCentered>
        {title}
      </StyledText>
      <StyledText variant="bodySm" secondary isCentered>
        {hint}
      </StyledText>
      <StyledText variant="bodySm" secondary isCentered>
        {t('editor.create.pdfWaitAway')}
      </StyledText>
      <View style={styles.waitingButton}>
        <Button
          label={t('editor.create.pdfBackground')}
          variant="secondary"
          onPress={onBackground}
          testID="pdf-import-background"
        />
      </View>
    </View>
  );
};

// Several recipes in the file: tick up to `max`, then «Додати K».
const FoundView = ({
  titles,
  picked,
  max,
  onToggle,
  onConfirm,
}: Found & { onToggle: (index: number) => void; onConfirm: () => void }) => {
  const { t } = useTranslation();
  const isFull = picked.size >= max;
  return (
    <View style={styles.content} testID="pdf-import-choice">
      <StyledText variant="titleMd" accessibilityRole="header">
        {t('editor.create.pdfFound', { count: titles.length })}
      </StyledText>
      <StyledText variant="bodySm" secondary>
        {t('editor.create.pdfPickHint', { count: max })}
      </StyledText>
      <View style={styles.choices}>
        {titles.map((title, index) => {
          const isPicked = picked.has(index);
          return (
            <Checkbox
              key={`${index}-${title}`}
              label={title}
              isChecked={isPicked}
              onToggle={() => onToggle(index)}
              isDisabled={!isPicked && isFull}
              testID={`pdf-import-recipe-${index}`}
            />
          );
        })}
      </View>
      <Button
        label={t('editor.create.pdfAdd', { count: picked.size })}
        onPress={onConfirm}
        isDisabled={picked.size === 0}
        testID="pdf-import-add"
      />
    </View>
  );
};

// The recipes are drafts now: open the first on E7, or leave them in «Чернетки» for later.
const ReadyView = ({
  titles,
  failed,
  limited,
  onOpen,
  onLater,
}: Ready & { onOpen: () => void; onLater: () => void }) => {
  const { t } = useTranslation();
  const [first] = titles;
  const isMany = titles.length > 1;
  return (
    <View style={styles.content} testID="pdf-import-ready">
      <StyledText variant="titleMd" accessibilityRole="header">
        {isMany ? t('editor.create.pdfReadyMany') : t('editor.create.pdfReadyOne')}
      </StyledText>
      <StyledText variant="body" secondary>
        {isMany
          ? t('editor.create.pdfReadyHintMany', { count: titles.length })
          : t('editor.create.pdfReadyHintOne', { title: first ?? '' })}
      </StyledText>
      {limited > 0 ? (
        <StyledText variant="bodySm" secondary>
          {t('editor.create.pdfReadyLimited')}
        </StyledText>
      ) : failed > 0 ? (
        <StyledText variant="bodySm" secondary>
          {t('editor.create.pdfSomeFailed')}
        </StyledText>
      ) : null}
      <View style={styles.actions}>
        <Button label={t('editor.create.pdfOpen')} onPress={onOpen} testID="pdf-import-open" />
        <Button
          label={t('editor.create.pdfLater')}
          variant="ghost"
          onPress={onLater}
          testID="pdf-import-later"
        />
      </View>
    </View>
  );
};

// E1 «З PDF-файлу» in the background (docs/06-interactions/E-create.md, owner decision
// 11.12.2026): the waiting, the recipes found in the file and the drafts made, shown wherever the
// person is when the server is done.
export const PdfImportSheet = ({
  isOpen,
  view,
  onBackground,
  onToggle,
  onConfirm,
  onOpen,
  onDismiss,
}: PdfImportSheetProps) => {
  const isWaiting = view.kind === 'waiting';
  return (
    <BottomSheet
      code={PDF_IMPORT_SHEET}
      isOpen={isOpen}
      onDismiss={onDismiss}
      hasCloseButton={!isWaiting}
      isDismissible={!isWaiting}
      isScrollable={view.kind === 'found'}
    >
      {view.kind === 'waiting' ? (
        <WaitingView {...view} onBackground={onBackground} />
      ) : view.kind === 'found' ? (
        <FoundView {...view} onToggle={onToggle} onConfirm={onConfirm} />
      ) : (
        <ReadyView {...view} onOpen={onOpen} onLater={onDismiss} />
      )}
    </BottomSheet>
  );
};
