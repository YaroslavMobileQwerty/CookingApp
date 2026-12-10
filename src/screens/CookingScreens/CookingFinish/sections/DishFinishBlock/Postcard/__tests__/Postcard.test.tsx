import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';

import { Postcard } from '..';

describe('Postcard', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('F7 · without a photo the frame offers to take one; the stars rate', async () => {
    const onPhoto = jest.fn();
    const onRate = jest.fn();
    await render(
      <Postcard
        recipeId="omelette"
        title="Омлет"
        photoUri={undefined}
        rating={undefined}
        onRate={onRate}
        onPhoto={onPhoto}
      />,
    );

    expect(screen.getByText('Омлет')).toBeTruthy();
    expect(screen.getByTestId('finish-made-with-omelette')).toHaveTextContent(
      'приготовано з CookMore',
    );
    await fireEvent.press(screen.getByTestId('finish-photo-omelette'));
    await fireEvent.press(screen.getByTestId('finish-star-omelette-4'));

    expect(onPhoto).toHaveBeenCalledTimes(1);
    expect(onRate).toHaveBeenCalledWith(4);
  });

  it('F7 · with a photo the frame shows it', async () => {
    await render(
      <Postcard
        recipeId="omelette"
        title="Омлет"
        photoUri="file:///photos/omelette.jpg"
        rating={5}
        onRate={jest.fn()}
        onPhoto={jest.fn()}
      />,
    );

    expect(screen.queryByTestId('finish-photo-omelette')).toBeNull();
    expect(screen.getByTestId('finish-photo-done-omelette')).toBeTruthy();
  });
});
