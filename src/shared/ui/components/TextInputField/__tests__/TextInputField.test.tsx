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
});
