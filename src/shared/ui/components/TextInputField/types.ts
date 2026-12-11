import type { ComponentRef, Ref } from 'react';
import type { TextInput, TextInputProps } from 'react-native';

import type { IconName } from '~/shared/ui/icons/glyphs';

export interface TextInputFieldProps extends Pick<
  TextInputProps,
  | 'value'
  | 'onChangeText'
  | 'onBlur'
  | 'onFocus'
  | 'onSubmitEditing'
  | 'keyboardType'
  | 'returnKeyType'
  | 'autoCapitalize'
  | 'autoComplete'
  | 'autoCorrect'
  | 'autoFocus'
  | 'maxLength'
  | 'secureTextEntry'
  | 'textContentType'
  | 'submitBehavior'
  // A fuller name for screen readers when the placeholder is shortened (E3 «к-ть»).
  | 'accessibilityLabel'
> {
  // Always from i18n; also the accessible name when there is no label.
  placeholder: string;
  label?: string;
  icon?: IconName;
  // Several lines that grow with the text: a description, a step's full text.
  isMultiline?: boolean;
  // With `isMultiline`: starts one line high and grows to about four (D3 «Поле введення»).
  // On one line: 44 pt high with tighter padding (E3 ingredient row, E4 «Коротко»).
  isCompact?: boolean;
  // The label sits inside the box, small, above the text (E2 «Назва», «Опис»).
  isLabelInside?: boolean;
  // A pill-shaped box for a search field (C1, C3 «що є вдома», B1 «Обрати рецепт»).
  isRound?: boolean;
  // A row with no box: the label on the left, the text on the right in semibold (E4 «Назва
  // таймера» on the light-blue timer block). The row's surface is the caller's.
  isInline?: boolean;
  // A validation message shown under the field.
  error?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
  testID?: string;
}
