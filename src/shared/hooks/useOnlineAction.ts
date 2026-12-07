import { useTranslation } from 'react-i18next';

import { track } from '~/shared/services/analytics';
import { useNetworkStore } from '~/shared/store/network';
import { useToastStore } from '~/shared/store/toast';

// The actions that need the network (docs/06-interactions/J-system.md, «Офлайн»). Each screen
// adds its own as it is built.
export type OnlineAction =
  | 'search'
  | 'comment'
  | 'photo'
  | 'ai'
  | 'import'
  | 'report'
  | 'block'
  | 'friends'
  | 'profile'
  | 'notifications'
  | 'settings'
  | 'account';

// J2 · «Дія, якій потрібна мережа»: offline, the action does not run and «Потрібна мережа» shows.
export const useOnlineAction = () => {
  const { t } = useTranslation();
  return (action: OnlineAction, run: () => void) => {
    if (useNetworkStore.getState().isOnline) {
      run();
      return;
    }
    track('offline_action_blocked', { action });
    useToastStore.getState().show(t('offline.actionBlocked'));
  };
};
