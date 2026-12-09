import { fireEvent, render, screen } from '@testing-library/react-native';

import { DottedRow } from '~/shared/ui/components/DottedRow';

describe('DottedRow', () => {
  it('reads the ingredient and its amount as one line', async () => {
    await render(<DottedRow name="Яйця" quantity="3 шт" />);

    expect(screen.getByLabelText('Яйця, 3 шт')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('without an amount reads the name alone', async () => {
    await render(<DottedRow name="Сковорідка" quantity="" />);

    expect(screen.getByLabelText('Сковорідка')).toBeTruthy();
  });

  it('works as a checklist row', async () => {
    const onToggle = jest.fn();
    await render(
      <DottedRow name="Шпинат" quantity="100 г" isChecked={false} onToggle={onToggle} />,
    );

    const row = screen.getByRole('checkbox', { name: 'Шпинат, 100 г' });
    expect(row).not.toBeChecked();

    await fireEvent.press(row);
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('shows a bought item as checked', async () => {
    await render(<DottedRow name="Молоко" quantity="1 л" isChecked onToggle={jest.fn()} />);

    expect(screen.getByRole('checkbox', { name: 'Молоко, 1 л' })).toBeChecked();
  });

  it('a handwritten row still toggles and reads the same', async () => {
    const onToggle = jest.fn();
    await render(
      <DottedRow name="Яйця" quantity="3 шт" isHandwritten isChecked={false} onToggle={onToggle} />,
    );

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Яйця, 3 шт' }));
    expect(onToggle).toHaveBeenCalledWith(true);
  });
});
