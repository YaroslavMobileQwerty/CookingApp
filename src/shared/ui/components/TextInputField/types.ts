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
> {
  // Always from i18n; also the accessible name when there is no label.
  placeholder: string;
  label?: string;
  icon?: IconName;
  // Several lines that grow with the text: a description, a step's full text.
  isMultiline?: boolean;
  // With `isMultiline`: starts one line high and grows to about four (D3 «Поле введення»).
  isCompact?: boolean;
  // A validation message shown under the field.
  error?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
  testID?: string;
}
