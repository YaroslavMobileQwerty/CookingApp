import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { FeedbackSection } from '~/screens/DevScreens/KitGallery/sections/FeedbackSection';
import i18n from '~/shared/i18n';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));

describe('FeedbackSection', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('spins the sample retry for a moment', async () => {
    jest.useFakeTimers();
    await render(<FeedbackSection />);

    await fireEvent.press(screen.getByRole('button', { name: 'Спробувати ще' }));
    expect(screen.getByRole('button', { name: 'Спробувати ще' })).toBeBusy();

    await act(async () => {
      jest.runAllTimers();
    });
    expect(screen.getByRole('button', { name: 'Спробувати ще' })).not.toBeBusy();
    jest.useRealTimers();
  });

  it('shows both toasts', async () => {
    await render(<FeedbackSection />);

    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Скасувати' })).toBeTruthy();
  });
});
