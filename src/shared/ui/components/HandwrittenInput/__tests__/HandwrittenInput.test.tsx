import { fireEvent, render, screen } from '@testing-library/react-native';

import { HandwrittenInput } from '~/shared/ui/components/HandwrittenInput';

describe('HandwrittenInput', () => {
  it('shows the placeholder and reports typed text', async () => {
    const onChangeText = jest.fn();
    await render(
      <HandwrittenInput placeholder="наступного разу…" value="" onChangeText={onChangeText} />,
    );

    await fireEvent.changeText(screen.getByLabelText('наступного разу…'), 'менше солі');

    expect(onChangeText).toHaveBeenCalledWith('менше солі');
  });
});
