export interface AddOwnChipProps {
  label: string;
  placeholder: string;
  maxLength: number;
  onAdd: (text: string) => void;
}
