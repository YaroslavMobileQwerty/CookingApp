import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ReportReason, ReportTarget } from '~/domain/moderation/reports';

import { keys } from '~/shared/api/keys';
import { blockUser, submitReport } from '~/shared/api/moderation';

// I6 «Надіслати». Needs the network: nothing is queued.
export const useSubmitReport = () =>
  useMutation({
    mutationFn: (input: { target: ReportTarget; reason: ReportReason; comment: string }) =>
      submitReport(input.target, input.reason, input.comment),
    retry: false,
  });

// I2 / I6 «Заблокувати». Needs the network: nothing is queued. The friendship ends with it, and the
// person's things leave every list.
export const useBlockUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { blockerId: string; blockedId: string }) =>
      blockUser(input.blockerId, input.blockedId),
    onSuccess: async () => {
      await Promise.all(
        [keys.profile.all, keys.people.all, keys.notifications.all, keys.search.all].map(queryKey =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
    retry: false,
  });
};
