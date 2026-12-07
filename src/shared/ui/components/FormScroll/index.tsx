import {
  type ComponentRef,
  createContext,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import {
  Keyboard,
  type EmitterSubscription,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
} from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import styles from './styles';
import type { FormScrollContextValue, FormScrollProps, RevealTarget } from './types';

const FormScrollContext = createContext<FormScrollContextValue | null>(null);

// For content under the focused input that must stay reachable, such as «Надіслати код ще раз»
// under the code field on A4. Null outside a FormScroll (a sheet moves itself).
export const useFormScroll = () => useContext(FormScrollContext);

// Every screen with a text input (forms-sheets-icons.mdc): keeps the focused field above the
// keyboard, closes the keyboard on a tap outside any input or on a drag, and lets a tap on another
// input move focus at once.
export const FormScroll = ({ children, ref, testID }: FormScrollProps) => {
  const { theme } = useUnistyles();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const pending = useRef<EmitterSubscription | null>(null);

  useEffect(() => () => pending.current?.remove(), []);

  const value = useMemo<FormScrollContextValue>(() => {
    // Scrolls just enough for the target's bottom edge to clear the keyboard's top.
    const scrollAbove = (target: RevealTarget, animated: boolean) => {
      requestAnimationFrame(() => {
        const keyboardTop = Keyboard.metrics()?.screenY;
        if (keyboardTop === undefined) return;
        target.current?.measureInWindow((_x, y, _width, height) => {
          const overlap = y + height + theme.space.s12 - keyboardTop;
          if (overlap <= 0) return;
          scrollRef.current?.scrollTo({ y: offset.current + overlap, animated });
        });
      });
    };
    return {
      reveal: target => {
        pending.current?.remove();
        // With the keyboard already up the target is moved at once. A field that brings its own
        // keyboard (A4: the number pad replaces the email one) makes the scroll view re-place
        // itself when that keyboard lands, so the target is checked again once it has.
        if (Keyboard.isVisible()) scrollAbove(target, false);
        pending.current = Keyboard.addListener('keyboardDidShow', () => {
          pending.current?.remove();
          pending.current = null;
          scrollAbove(target, true);
        });
      },
    };
  }, [theme.space.s12]);

  useImperativeHandle(
    ref,
    () => ({
      scrollToTarget: target => {
        const scroll = scrollRef.current;
        if (!scroll) return;
        target.current?.measureInWindow((_x, y) => {
          scroll.measureInWindow((_sx, scrollTop) => {
            const top = offset.current + y - scrollTop - theme.space.s16;
            scroll.scrollTo({ y: Math.max(0, top), animated: true });
          });
        });
      },
    }),
    [theme.space.s16],
  );

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  };

  return (
    <FormScrollContext.Provider value={value}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        testID={testID}
      >
        {children}
      </ScrollView>
    </FormScrollContext.Provider>
  );
};
