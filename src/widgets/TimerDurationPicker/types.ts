export interface TimerDurationPickerProps {
  durationSec: number;
  onChange: (durationSec: number) => void;
  // A preset chip was tapped (it also calls `onChange`).
  onPresetTap: (durationSec: number) => void;
  // Prefix of the inner test IDs: `<testID>-preset-<sec>`, `<testID>-minutes`, `<testID>-seconds`.
  testID: string;
}
