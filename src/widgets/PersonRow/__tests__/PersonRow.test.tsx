import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PersonRow } from '~/widgets/PersonRow';

describe('PersonRow', () => {
  it('opens the profile from the name and keeps the buttons apart', async () => {
    const onPress = jest.fn();
    const onAccept = jest.fn();
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <PersonRow
          name="Тарас"
          avatarPath={null}
          subtitle="Хоче дружити"
          onPress={onPress}
          trailing={
            <Text accessibilityRole="button" onPress={onAccept}>
              accept
            </Text>
          }
          testID="row"
        />
      </QueryClientProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Тарас, Хоче дружити' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('accept'));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
