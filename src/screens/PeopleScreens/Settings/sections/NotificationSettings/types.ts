import type { CommunitySettings } from '~/shared/api/people';

export type CommunityNotificationKey = 'notifyComments' | 'notifyFriends';

export interface NotificationSettingsProps {
  timerNotifications: boolean;
  onTimerNotificationsChange: (value: boolean) => void;
  // Comments and friends belong to an account: none for a guest, or until they load.
  community?: Pick<CommunitySettings, CommunityNotificationKey>;
  onCommunityChange: (key: CommunityNotificationKey, value: boolean) => void;
  // The system permission is missing: «Увімкнути» on top.
  isSystemOff: boolean;
  onEnable: () => void;
}
