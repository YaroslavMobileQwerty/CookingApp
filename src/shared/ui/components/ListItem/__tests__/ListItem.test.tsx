import { fireEvent, render, screen } from '@testing-library/react-native';

import { ListItem } from '~/shared/ui/components/ListItem';
import { Toggle } from '~/shared/ui/components/Toggle';

describe('ListItem', () => {
  it('is a button named by its title and subtitle when pressable', async () => {
    const onPress = jest.fn();
    await render(<ListItem title="Одиниці" subtitle="метричні" icon="globe" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Одиниці, метричні' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('holds a control instead of being pressable itself', async () => {
    await render(
      <ListItem
        title="Вібрація"
        trailing={<Toggle isOn onToggle={jest.fn()} accessibilityLabel="Вібрація" />}
      />,
    );

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('switch', { name: 'Вібрація' })).toBeTruthy();
  });

  it('renders a destructive row', async () => {
    await render(<ListItem title="Видалити акаунт" icon="trash" isDanger onPress={jest.fn()} />);

    expect(screen.getByText('Видалити акаунт')).toBeTruthy();
  });
});
