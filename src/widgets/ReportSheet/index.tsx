import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { canSubmitReport, REPORT_COMMENT_MAX, REPORT_REASONS } from '~/domain/moderation/reports';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Radio } from '~/shared/ui/components/Radio';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { ReportSheetProps } from './types';

export const REPORT_SHEET = 'sheet_report';

// I6 · Скарга (docs/06-interactions/I-people.md): one reason from the list, a comment (needed for
// «інше» only), «Надіслати»; then «Дякуємо, перевіримо» with «Заблокувати автора» and «Готово».
export const ReportSheet = ({
  isOpen,
  phase,
  reason,
  comment,
  isSending,
  canBlockAuthor,
  onReason,
  onComment,
  onSubmit,
  onBlockAuthor,
  onDone,
  onDismiss,
}: ReportSheetProps) => {
  const { t } = useTranslation();

  return (
    <BottomSheet code={REPORT_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      {phase === 'form' ? (
        <View style={styles.content} testID="report-form">
          <StyledText variant="titleMd" accessibilityRole="header">
            {t('report.title')}
          </StyledText>
          <View style={styles.reasons} accessibilityRole="radiogroup">
            {REPORT_REASONS.map(item => (
              <Radio
                key={item}
                label={t(`report.reasons.${item}`)}
                isSelected={reason === item}
                onSelect={() => onReason(item)}
                testID={`report-reason-${item}`}
              />
            ))}
          </View>
          <TextInputField
            placeholder={t(
              reason === 'other' ? 'report.commentRequired' : 'report.commentOptional',
            )}
            value={comment}
            onChangeText={onComment}
            maxLength={REPORT_COMMENT_MAX}
            isMultiline
            testID="report-comment"
          />
          <View style={styles.actions}>
            <Button
              label={t('report.submit')}
              onPress={onSubmit}
              isDisabled={!canSubmitReport(reason, comment)}
              isLoading={isSending}
              testID="report-submit"
            />
          </View>
        </View>
      ) : (
        <View style={styles.content} testID="report-sent">
          <StyledText variant="titleMd" accessibilityRole="header">
            {t('report.thanks')}
          </StyledText>
          <View style={styles.actions}>
            {canBlockAuthor && (
              <Button
                label={t('report.blockAuthor')}
                variant="secondary"
                onPress={onBlockAuthor}
                testID="report-block"
              />
            )}
            <Button label={t('report.done')} onPress={onDone} testID="report-done" />
          </View>
        </View>
      )}
    </BottomSheet>
  );
};
