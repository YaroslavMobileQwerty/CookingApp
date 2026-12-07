import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// The system «Reduce Transparency» setting (iOS). Android has no such setting and reports false.
export const useReduceTransparency = (): boolean => {
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    let isMounted = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then(value => {
      if (isMounted) setIsEnabled(value);
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      setIsEnabled,
    );
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  return isEnabled;
};
