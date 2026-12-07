import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { track, trackSheetClosed, trackSheetOpened } from '~/shared/services/analytics';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { StyledText } from '~/shared/ui/components/StyledText';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

describe('BottomSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders its content, without «×» unless asked', async () => {
    await render(
      <BottomSheet code="sheet_filters" isOpen onDismiss={jest.fn()}>
        <StyledText variant="body">Фільтри</StyledText>
      </BottomSheet>,
    );

    expect(screen.getByText('Фільтри')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Закрити' })).toBeNull();
  });

  it('reports «×» as a dismissal without an action', async () => {
    const onDismiss = jest.fn();
    await render(
      <BottomSheet code="sheet_timer_detail" isOpen onDismiss={onDismiss} hasCloseButton>
        <StyledText variant="body">Таймер</StyledText>
      </BottomSheet>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Закрити' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('sheet_dismissed', { sheet: 'sheet_timer_detail' });
  });

  it('reports itself as a screen once per opening', async () => {
    const sheet = (isOpen: boolean) => (
      <BottomSheet code="sheet_filters" isOpen={isOpen} onDismiss={jest.fn()}>
        <StyledText variant="body">Фільтри</StyledText>
      </BottomSheet>
    );

    const { rerender } = await render(sheet(false));
    expect(trackSheetOpened).not.toHaveBeenCalled();

    await rerender(sheet(true));
    await rerender(sheet(true));
    expect(trackSheetOpened).toHaveBeenCalledTimes(1);
    expect(trackSheetOpened).toHaveBeenCalledWith('sheet_filters');
    expect(trackSheetClosed).not.toHaveBeenCalled();
  });

  // The library ignores present() after a dismiss() on a sheet that was never shown.
  it('does not dismiss a sheet that was never presented', async () => {
    const { BottomSheetModal } = jest.requireMock<{
      BottomSheetModal: { prototype: { present: () => void; dismiss: () => void } };
    }>('@gorhom/bottom-sheet');
    const present = jest.spyOn(BottomSheetModal.prototype, 'present');
    const dismiss = jest.spyOn(BottomSheetModal.prototype, 'dismiss');
    const sheet = (isOpen: boolean) => (
      <BottomSheet code="sheet_filters" isOpen={isOpen} onDismiss={jest.fn()}>
        <StyledText variant="body">Фільтри</StyledText>
      </BottomSheet>
    );

    const { rerender } = await render(sheet(false));
    expect(dismiss).not.toHaveBeenCalled();

    await rerender(sheet(true));
    expect(present).toHaveBeenCalledTimes(1);

    await rerender(sheet(false));
    expect(dismiss).toHaveBeenCalledTimes(1);
  });
});
