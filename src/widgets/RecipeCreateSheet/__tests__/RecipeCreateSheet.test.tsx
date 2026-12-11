import { render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { RecipeCreateSheet } from '~/widgets/RecipeCreateSheet';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

describe('RecipeCreateSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('E1 · lists the ways to add a recipe, «З PDF-файлу» among them', async () => {
    await render(
      <RecipeCreateSheet
        isOpen
        drafts={[]}
        onSelect={jest.fn()}
        onResume={jest.fn()}
        onDismiss={jest.fn()}
      />,
    );

    expect(screen.getByText('Написати самому')).toBeTruthy();
    expect(screen.getByText('З PDF-файлу')).toBeTruthy();
  });
});
