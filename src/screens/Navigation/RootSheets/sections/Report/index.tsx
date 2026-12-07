import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ReportReason, ReportTarget } from '~/domain/moderation/reports';
import { useBlockUser, useSubmitReport } from '~/shared/api/mutations/moderation';
import { ModerationError } from '~/shared/api/moderation';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useReportStore } from '~/shared/store/report';
import { useToastStore } from '~/shared/store/toast';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { ReportSheet } from '~/widgets/ReportSheet';

export const BLOCK_CONFIRM_SHEET = 'sheet_block_confirm';

const errorCode = (error: unknown): string =>
  error instanceof ModerationError ? error.code : 'failed';

interface ReportFlowProps {
  target: ReportTarget;
}

// One report from opening to «Готово»; a new target starts a new one (`key`).
const ReportFlow = ({ target }: ReportFlowProps) => {
  const { t } = useTranslation();
  const close = useReportStore(state => state.close);
  const myId = useAuthStore(state => state.user?.id);
  const showToast = useToastStore(state => state.show);
  const runOnline = useOnlineAction();
  const submit = useSubmitReport();
  const block = useBlockUser();
  const [phase, setPhase] = useState<'form' | 'sent'>('form');
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [comment, setComment] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const authorId = target.userId && target.userId !== myId ? target.userId : undefined;

  const failed = (action: 'report' | 'block', error: unknown) => {
    const code = errorCode(error);
    if (code === 'offline') {
      track('offline_action_blocked', { action });
      showToast(t('offline.actionBlocked'));
      return;
    }
    track('action_failed', { action, error_code: code });
    showToast(t(action === 'report' ? 'report.failed' : 'report.blockFailed'));
  };

  const handleSubmit = () => {
    if (!reason) return;
    runOnline('report', () => {
      submit.mutate(
        { target, reason, comment },
        {
          onSuccess: () => {
            track('report_submitted', {
              target_kind: target.kind,
              reason,
              has_comment: comment.trim().length > 0,
            });
            setPhase('sent');
          },
          onError: error => failed('report', error),
        },
      );
    });
  };

  // I2 «Заблокувати»: after the confirmation the author's things are gone for me, and the opener
  // leaves them (D1 goes back).
  const handleBlock = () => {
    setIsConfirmOpen(false);
    if (!authorId || !myId) return;
    runOnline('block', () => {
      block.mutate(
        { blockerId: myId, blockedId: authorId },
        {
          onSuccess: () => {
            track('user_blocked', { target_user_id: authorId, source: 'report' });
            const { onBlocked } = useReportStore.getState();
            close();
            showToast(t('report.blocked'));
            onBlocked?.();
          },
          onError: error => failed('block', error),
        },
      );
    });
  };

  return (
    <>
      <ReportSheet
        isOpen={!isConfirmOpen}
        phase={phase}
        reason={reason}
        comment={comment}
        isSending={submit.isPending || block.isPending}
        canBlockAuthor={authorId !== undefined && myId !== undefined}
        onReason={setReason}
        onComment={setComment}
        onSubmit={handleSubmit}
        onBlockAuthor={() => setIsConfirmOpen(true)}
        onDone={close}
        onDismiss={close}
      />
      <ConfirmSheet
        code={BLOCK_CONFIRM_SHEET}
        isOpen={isConfirmOpen}
        title={t('report.blockConfirm.title')}
        message={t('report.blockConfirm.message')}
        confirmLabel={t('report.blockConfirm.confirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleBlock}
        onDismiss={() => setIsConfirmOpen(false)}
        testID="report-block-confirm"
      />
    </>
  );
};

// The one I6 sheet of the app, opened through `useReportStore`.
export const Report = () => {
  const target = useReportStore(state => state.target);
  if (!target) return null;
  return <ReportFlow key={`${target.kind}:${target.id}`} target={target} />;
};
