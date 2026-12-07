import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CookingSession } from '~/domain/cooking/types';
import { miniPanelView } from '~/domain/cooking/view';
import { useNow } from '~/shared/hooks/useNow';
import { track } from '~/shared/services/analytics';
import { selectActiveSession, useCookingSessionStore } from '~/shared/store/cookingSession';
import { CookingMiniPanel } from '~/widgets/CookingMiniPanel';

import styles from './styles';

// F8 lives over the tabs only: F2 and the other stack screens cover the tab bar, so «F2 is not
// on screen» holds by construction.
export const MiniPanelSlot = () => {
  const session = useCookingSessionStore(selectActiveSession);
  return session ? <ActiveMiniPanel session={session} /> : null;
};

// The clock ticks only while a session runs.
const ActiveMiniPanel = ({ session }: { session: CookingSession }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const now = useNow();
  const recipes = useCookingSessionStore(state => state.recipes);
  const acknowledge = useCookingSessionStore(state => state.acknowledge);
  const view = miniPanelView(session, recipes, now, { defaultCall: t('cooking.ring.default') });

  // F8 · «Панель»: F2 opens on the current step.
  const handlePress = () => {
    track('mini_panel_tapped', { state: view.state });
    router.navigate({ pathname: '/cook/[sessionId]', params: { sessionId: session.id } });
  };

  return (
    <View style={styles.slot}>
      <CookingMiniPanel
        view={view}
        onPress={handlePress}
        onAcknowledge={stepId => acknowledge(stepId, 'mini_panel')}
        testID="mini-panel"
      />
    </View>
  );
};
