import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { type ComponentRef, createContext, type Ref, useContext } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

// True inside a BottomSheet. The kit's text inputs read it: inside a sheet they render the
// library's input, the only one that lifts the sheet above the keyboard; outside a sheet that
// input would throw, so a plain TextInput is used.
export const InSheetContext = createContext(false);

export const SheetTextInput = ({
  ref,
  ...props
}: TextInputProps & { ref?: Ref<ComponentRef<typeof TextInput>> }) => {
  const isInSheet = useContext(InSheetContext);
  if (!isInSheet) return <TextInput ref={ref} {...props} />;
  return (
    <BottomSheetTextInput ref={ref as Ref<ComponentRef<typeof BottomSheetTextInput>>} {...props} />
  );
};
