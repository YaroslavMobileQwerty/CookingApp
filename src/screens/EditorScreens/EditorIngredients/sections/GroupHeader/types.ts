export interface GroupHeaderProps {
  name: string;
  isFocused: boolean;
  onChangeName: (name: string) => void;
  testID?: string;
}
