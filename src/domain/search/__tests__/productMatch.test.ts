import type { Product } from '~/domain/products/catalog';
import { findProductByName, matchProducts } from '~/domain/search/match';

const product = (id: string, uk: string, aliases: string[] = []): Product => ({
  id,
  department: 'produce',
  tags: [],
  names: { uk, en: id, de: id, pt: id },
  ...(aliases.length > 0 ? { aliases: { uk: aliases } } : {}),
});

const CATALOGUE = [
  product('green-onion', 'Зелена цибуля'),
  product('onion', 'Цибуля', ['цибулина']),
  product('potato', 'Картопля', ['бульба']),
];

// E3, G1 and C2 suggestions from the catalogue.
describe('matchProducts', () => {
  it('finds a product by a synonym and puts the earliest match first', () => {
    expect(matchProducts(CATALOGUE, 'цибул', 'uk').map(item => item.id)).toEqual([
      'onion',
      'green-onion',
    ]);
    expect(matchProducts(CATALOGUE, 'бульб', 'uk').map(item => item.id)).toEqual(['potato']);
  });

  it('waits for two letters', () => {
    expect(matchProducts(CATALOGUE, 'ц', 'uk')).toEqual([]);
  });
});

describe('findProductByName', () => {
  it('finds the product a name or synonym names exactly, ignoring case and spaces', () => {
    expect(findProductByName(CATALOGUE, ' ЦИБУЛЯ ', 'uk')?.id).toBe('onion');
    expect(findProductByName(CATALOGUE, 'бульба', 'uk')?.id).toBe('potato');
  });

  it('finds nothing for a part of a name or an empty field', () => {
    expect(findProductByName(CATALOGUE, 'цибул', 'uk')).toBeUndefined();
    expect(findProductByName(CATALOGUE, '  ', 'uk')).toBeUndefined();
  });
});
