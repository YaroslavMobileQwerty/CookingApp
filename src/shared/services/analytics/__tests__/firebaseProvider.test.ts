import { logEvent, setAnalyticsCollectionEnabled } from '@react-native-firebase/analytics';

import { firebaseProvider, toFirebaseParams } from '~/shared/services/analytics/firebaseProvider';

describe('firebaseProvider', () => {
  it('turns properties into Firebase parameters', () => {
    expect(
      toFirebaseParams({
        screen: 'F2',
        steps_done: 3,
        is_guest: true,
        recipe_ids: ['a', 'b'],
        cooking_session_id: undefined,
        long: 'x'.repeat(120),
      }),
    ).toEqual({
      screen: 'F2',
      steps_done: 3,
      is_guest: 'true',
      recipe_ids: 'a,b',
      long: 'x'.repeat(100),
    });
  });

  it('turns collection on before the first event only', async () => {
    await firebaseProvider.logEvent({
      name: 'screen_viewed',
      properties: { screen: 'B1' },
      occurredAt: 0,
    });
    await firebaseProvider.logEvent({
      name: 'screen_viewed',
      properties: { screen: 'D1' },
      occurredAt: 0,
    });
    expect(setAnalyticsCollectionEnabled).toHaveBeenCalledTimes(1);
    expect(logEvent).toHaveBeenLastCalledWith({}, 'screen_viewed', { screen: 'D1' });
  });
});
