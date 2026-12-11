export interface DiscoverHeaderProps {
  onBack: () => void;
  // «×»: leaves the whole of «Не знаю, що хочу»; none on the entry.
  onClose?: () => void;
  // The path's name over the title, with a blue dot (C3 · «Що є вдома», «Чого хочеться», C4).
  path?: string;
  // None on a state screen of C4 (recognising, nothing found), whose title stands in the middle.
  title?: string;
  subtitle?: string;
  testID?: string;
}
