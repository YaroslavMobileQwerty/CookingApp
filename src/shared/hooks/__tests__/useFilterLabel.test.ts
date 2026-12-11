import { renderHook } from '@testing-library/react-native';

import { useFilterLabel } from '~/shared/hooks/useFilterLabel';
import i18n from '~/shared/i18n';

jest.mock('~/shared/api/queries/products', () => ({
  useProductCatalogue: () => ({ products: [], find: () => undefined }),
}));

describe('useFilterLabel', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('names an A3 cuisine and a C2-only cuisine', async () => {
    const { result } = await renderHook(() => useFilterLabel());

    expect(result.current.label({ filter: 'cuisine', value: 'italian' })).toBe('італійська');
    expect(result.current.label({ filter: 'cuisine', value: 'german' })).toBe('німецька');
  });
});
