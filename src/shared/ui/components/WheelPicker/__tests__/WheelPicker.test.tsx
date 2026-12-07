import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import i18n from '~/shared/i18n';
import { feedback } from '~/shared/services/haptics';
import { WheelPicker } from '~/shared/ui/components/WheelPicker';

jest.mock('~/shared/services/haptics', () => ({ feedback: jest.fn() }));

const wrapper = GestureHandlerRootView;

const options = [0, 5, 10, 15].map(value => ({
  value,
  label: String(value).padStart(2, '0'),
  accessibilityLabel: `${value} с`,
}));

const step = (actionName: 'increment' | 'decrement') =>
  fireEvent(screen.getByTestId('wheel'), 'accessibilityAction', { nativeEvent: { actionName } });

describe('WheelPicker', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('is an adjustable control that says its value and shows every option', async () => {
    await render(
      <WheelPicker
        options={options}
        value={10}
        onChange={jest.fn()}
        label="Секунди"
        caption="с"
        testID="wheel"
      />,
      { wrapper },
    );

    const wheel = screen.getByRole('adjustable', { name: 'Секунди' });
    expect(wheel.props.accessibilityValue).toEqual({ text: '10 с' });
    expect(wheel.props.accessibilityActions.map(({ name }: { name: string }) => name)).toEqual([
      'increment',
      'decrement',
    ]);
    expect(screen.getByText('05')).toBeTruthy();
    expect(screen.getByText('15')).toBeTruthy();
    expect(screen.getByText('с', { includeHiddenElements: true })).toBeTruthy();
  });

  it('a screen reader steps it one option up or down', async () => {
    const onChange = jest.fn();
    await render(
      <WheelPicker
        options={options}
        value={5}
        onChange={onChange}
        label="Секунди"
        testID="wheel"
      />,
      { wrapper },
    );

    await step('increment');
    expect(onChange).toHaveBeenLastCalledWith(10);

    await step('decrement');
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(feedback).not.toHaveBeenCalled();
  });

  it('stops at the first and the last option', async () => {
    const onChange = jest.fn();
    const { rerender } = await render(
      <WheelPicker
        options={options}
        value={0}
        onChange={onChange}
        label="Секунди"
        testID="wheel"
      />,
      { wrapper },
    );

    await step('decrement');
    expect(onChange).not.toHaveBeenCalled();

    await rerender(
      <WheelPicker
        options={options}
        value={15}
        onChange={onChange}
        label="Секунди"
        testID="wheel"
      />,
    );
    await step('increment');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a value outside the options shows the nearest one', async () => {
    const onChange = jest.fn();
    await render(
      <WheelPicker
        options={options}
        value={99}
        onChange={onChange}
        label="Секунди"
        testID="wheel"
      />,
      { wrapper },
    );

    expect(screen.getByTestId('wheel').props.accessibilityValue).toEqual({ text: '15 с' });
    await step('decrement');
    expect(onChange).toHaveBeenLastCalledWith(10);
  });

  it('follows a value set from outside', async () => {
    const { rerender } = await render(
      <WheelPicker
        options={options}
        value={0}
        onChange={jest.fn()}
        label="Секунди"
        testID="wheel"
      />,
      { wrapper },
    );

    await rerender(
      <WheelPicker
        options={options}
        value={5}
        onChange={jest.fn()}
        label="Секунди"
        testID="wheel"
      />,
    );

    expect(screen.getByTestId('wheel').props.accessibilityValue).toEqual({ text: '5 с' });
  });
});
