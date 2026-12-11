export interface QueryPanelProps {
  // «Що є вдома» or «Чого хочеться».
  label: string;
  // What was chosen, on one line.
  summary: string;
  onChange: () => void;
}
