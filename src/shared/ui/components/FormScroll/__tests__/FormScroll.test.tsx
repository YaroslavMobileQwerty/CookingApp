import { render, screen } from '@testing-library/react-native';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';

import { FormScroll, useFormScroll } from '~/shared/ui/components/FormScroll';
import { TextInputField } from '~/shared/ui/components/TextInputField';

const KEYBOARD_TOP = 500;

// Stands for the A4 resend row: asks to be revealed as soon as it mounts.
const RevealOnMount = ({ bottom }: { bottom: number }) => {
  const formScroll = useFormScroll();
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (ref.current) {
      jest
        .spyOn(ref.current, 'measureInWindow')
        .mockImplementation(callback => callback(0, bottom - 40, 300, 40));
    }
    formScroll?.reveal(ref);
  }, [formScroll, bottom]);
  return <View ref={ref} />;
};

describe('FormScroll', () => {
  beforeEach(() => {
    jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => {
      callback(0);
      return 0;
    });
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
    jest
      .spyOn(Keyboard, 'metrics')
      .mockReturnValue({ screenX: 0, screenY: KEYBOARD_TOP, width: 400, height: 300 });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps taps on inputs and moves the content above the keyboard', async () => {
    await render(
      <FormScroll testID="form">
        <TextInputField placeholder="Назва рецепта" />
      </FormScroll>,
    );

    const scroll = screen.getByTestId('form');
    expect(scroll).toHaveProp('keyboardShouldPersistTaps', 'handled');
    expect(scroll).toHaveProp('automaticallyAdjustKeyboardInsets', true);
    expect(screen.getByPlaceholderText('Назва рецепта')).toBeTruthy();
  });

  it('scrolls content under the keyboard just above it', async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockClear();
    await render(
      <FormScroll>
        <RevealOnMount bottom={KEYBOARD_TOP + 60} />
      </FormScroll>,
    );

    // 60 under the keyboard plus the 12 pt gap above it, at once.
    expect(scrollTo).toHaveBeenCalledWith({ y: 72, animated: false });
  });

  it('checks again once a new keyboard lands', async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockClear();
    let onShow: (() => void) | undefined;
    jest.spyOn(Keyboard, 'addListener').mockImplementation((_event, listener) => {
      onShow = listener as () => void;
      return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
    });
    await render(
      <FormScroll>
        <RevealOnMount bottom={KEYBOARD_TOP + 60} />
      </FormScroll>,
    );
    scrollTo.mockClear();

    onShow?.();

    expect(scrollTo).toHaveBeenCalledWith({ y: 72, animated: true });
  });

  it('does not scroll content the keyboard leaves visible', async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockClear();
    await render(
      <FormScroll>
        <RevealOnMount bottom={KEYBOARD_TOP - 100} />
      </FormScroll>,
    );

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
