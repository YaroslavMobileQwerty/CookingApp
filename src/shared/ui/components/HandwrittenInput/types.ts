import type { ComponentRef, Ref } from 'react';
import type { TextInput, TextInputProps } from 'react-native';

export interface HandwrittenInputProps extends Pick<
  TextInputProps,
  | 'value'
  | 'onChangeText'
  | 'onBlur'
  | 'onSubmitEditing'
  | 'returnKeyType'
  | 'submitBehavior'
  | 'autoFocus'
  | 'maxLength'
  | 'keyboardType'
> {
  // Always from i18n; also the accessible name.
  placeholder: string;
  isMultiline?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
  testID?: string;
}
