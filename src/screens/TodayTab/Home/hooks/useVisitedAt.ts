import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

// B1 · «На обід / сніданок / вечерю» (decision 11.12.2026): other cards on every new visit. A visit
// is the app's launch, its return from the background and a tap on the «Сьогодні» tab from
// another tab. Coming back from a recipe opened here is not a new visit: the cards stay.
export const useVisitedAt = (): number => {
  const navigation = useNavigation();
  const [visitedAt, setVisitedAt] = useState(Date.now);

  useEffect(() => {
    // `tabPress` comes before the tab takes focus, so `isFocused` still says where we were.
    const unsubscribe = navigation.addListener('tabPress' as never, () => {
      if (!navigation.isFocused()) setVisitedAt(Date.now());
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    let current = AppState.currentState;
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'active' && current === 'background') setVisitedAt(Date.now());
      current = next;
    });
    return () => subscription.remove();
  }, []);

  return visitedAt;
};
