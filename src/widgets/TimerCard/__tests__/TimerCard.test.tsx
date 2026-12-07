import { render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { TimerCard } from '~/widgets/TimerCard';

describe('TimerCard', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('F2 · a reminder shows under the label', async () => {
    await render(
      <TimerCard
        timer={{
          stepId: 's',
          label: 'соус',
          call: 'Готово!',
          ink: 'third',
          process: 'pan',
          status: 'running',
          remainingSec: 65,
          overdueSec: 0,
          progress: 0.2,
          hint: 'помішай',
        }}
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText('01:05')).toBeTruthy();
    expect(screen.getByText('помішай')).toBeTruthy();
  });
});
