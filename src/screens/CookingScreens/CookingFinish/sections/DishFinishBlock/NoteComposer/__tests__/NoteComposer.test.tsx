import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';

import { NoteComposer } from '..';

describe('NoteComposer', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('F7 · counts the characters and saves the trimmed note', async () => {
    const onSave = jest.fn();
    await render(
      <NoteComposer
        recipeId="omelette"
        title="Омлет"
        photoUri={undefined}
        rating={4}
        onSave={onSave}
        onCancel={jest.fn()}
      />,
    );

    expect(screen.getByTestId('note-save')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('note-input'), ' менше солі ');
    expect(screen.getByTestId('finish-note-count')).toHaveTextContent('12 / 200');
    await fireEvent.press(screen.getByTestId('note-save'));

    expect(onSave).toHaveBeenCalledWith('менше солі');
  });

  it('F7 · «Скасувати» closes without a note', async () => {
    const onCancel = jest.fn();
    const onSave = jest.fn();
    await render(
      <NoteComposer
        recipeId="omelette"
        title="Омлет"
        photoUri={undefined}
        rating={undefined}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );

    await fireEvent.press(screen.getByTestId('note-cancel'));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});
