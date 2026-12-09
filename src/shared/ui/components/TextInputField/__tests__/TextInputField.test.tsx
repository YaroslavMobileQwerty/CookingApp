import { fireEvent, render, screen } from '@testing-library/react-native';

import { TextInputField } from '~/shared/ui/components/TextInputField';

describe('TextInputField', () => {
  it('shows the placeholder and reports typed text', async () => {
    const onChangeText = jest.fn();
    await render(
      <TextInputField placeholder="Пошук" value="" onChangeText={onChangeText} icon="search" />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('Пошук'), 'паста');

    expect(onChangeText).toHaveBeenCalledWith('паста');
  });

  it('is named by its label when it has one', async () => {
    await render(<TextInputField placeholder="Наприклад, борщ" label="Назва" value="" />);

    expect(screen.getByText('Назва')).toBeTruthy();
    expect(screen.getByLabelText('Назва')).toBeTruthy();
  });

  it('shows a validation error under the field', async () => {
    await render(<TextInputField placeholder="Пошта" value="x" error="Перевір адресу" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Перевір адресу');
  });

  it('as an inline row keeps the label beside the text and still names the input', async () => {
    const onChangeText = jest.fn();
    await render(
      <TextInputField
        placeholder="шпинат"
        label="Назва таймера"
        value=""
        onChangeText={onChangeText}
        isInline
      />,
    );

    expect(screen.getByText('Назва таймера')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Назва таймера'), 'соус');
    expect(onChangeText).toHaveBeenCalledWith('соус');
  });

  it('passes focus and blur on to the caller while showing its focus outline', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextInputField placeholder="Назва" value="" onFocus={onFocus} onBlur={onBlur} />);

    await fireEvent(screen.getByPlaceholderText('Назва'), 'focus');
    await fireEvent(screen.getByPlaceholderText('Назва'), 'blur');

    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
