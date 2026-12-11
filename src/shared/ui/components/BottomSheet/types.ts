import type { ReactNode } from 'react';

export interface BottomSheetProps {
  // The sheet's code from the interaction tables (`sheet_filters`): the `screen` of its
  // `screen_viewed` and the `sheet` of its `sheet_dismissed`.
  code: string;
  isOpen: boolean;
  // Swipe down, scrim tap or «×»: closed without an action. Set `isOpen` to false here.
  // Closing after an action is the parent setting `isOpen` to false, and does not call this.
  onDismiss: () => void;
  // Shows «×» at the top right.
  hasCloseButton?: boolean;
  // False: no swipe down and no scrim tap; only the sheet's own buttons close it. While a sheet
  // is busy, a swipe would hide it while its parent still holds it open, and it would not reopen.
  isDismissible?: boolean;
  // The content scrolls once the sheet reaches the top of the screen: long lists of rows.
  isScrollable?: boolean;
  children: ReactNode;
}
