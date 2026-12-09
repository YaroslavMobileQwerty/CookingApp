import { placeMenu } from '~/screens/RecipeScreens/Notebook/sections/RowMenu/placement';

const host = { x: 0, y: 0, width: 400, height: 800 };
const bounds = { gap: 8, top: 60, bottom: 40 };

describe('placeMenu', () => {
  it('puts the card under the row when it fits', () => {
    const row = { x: 20, y: 200, width: 360, height: 40 };

    expect(placeMenu(row, host, 150, bounds)).toBe(248);
  });

  it('puts the card over the row near the bottom of the page', () => {
    const row = { x: 20, y: 650, width: 360, height: 40 };

    expect(placeMenu(row, host, 150, bounds)).toBe(492);
  });

  it('never goes above the top bound', () => {
    const row = { x: 20, y: 100, width: 360, height: 600 };

    expect(placeMenu(row, host, 150, bounds)).toBe(60);
  });

  it('counts from the host, not from the window', () => {
    const row = { x: 20, y: 300, width: 360, height: 40 };

    expect(placeMenu(row, { ...host, y: 100 }, 150, bounds)).toBe(248);
  });
});
