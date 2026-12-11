import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, View } from 'react-native';
import { ReduceMotion } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { track, trackSheetClosed, trackSheetOpened } from '~/shared/services/analytics';
import { IconButton } from '~/shared/ui/components/IconButton';

import { InSheetContext } from './SheetTextInput';
import styles from './styles';
import type { BottomSheetProps } from './types';

export { BottomSheetProvider } from './BottomSheetProvider';

// The scrim is fully opaque at its own colour, which already carries the 40 % alpha.
const SCRIM_OPACITY = 1;

const Backdrop = (props: BottomSheetBackdropProps) => (
  <BottomSheetBackdrop
    {...props}
    appearsOnIndex={0}
    disappearsOnIndex={-1}
    opacity={SCRIM_OPACITY}
    pressBehavior="close"
    style={[props.style, styles.backdrop]}
  />
);

// A sheet that only its own buttons may close: a tap on the scrim does nothing.
const FixedBackdrop = (props: BottomSheetBackdropProps) => (
  <BottomSheetBackdrop
    {...props}
    appearsOnIndex={0}
    disappearsOnIndex={-1}
    opacity={SCRIM_OPACITY}
    pressBehavior="none"
    style={[props.style, styles.backdrop]}
  />
);

// The only modal in the app. It renders through BottomSheetModalProvider at the root, so the scrim
// covers the whole screen, the tab bar included. It is also the one place sheets report
// themselves: `screen_viewed` on opening, `sheet_dismissed` on a close without an action.
export const BottomSheet = ({
  code,
  isOpen,
  onDismiss,
  hasCloseButton = false,
  isScrollable = false,
  isDismissible = true,
  children,
}: BottomSheetProps) => {
  const { t } = useTranslation();
  const { theme, rt } = useUnistyles();
  const sheetRef = useRef<BottomSheetModal>(null);
  const isOpenRef = useRef(isOpen);
  // «×» reports the dismissal itself, so the close that follows is not reported twice.
  const isDismissReportedRef = useRef(false);
  // dismiss() on a modal that is not on screen leaves it «dismissing», and the library then
  // ignores every later present(). Only a presented sheet is dismissed.
  const isPresentedRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
      if (!isPresentedRef.current) trackSheetOpened(code);
      isPresentedRef.current = true;
      // A focused field elsewhere keeps the keyboard up, and the sheet would rise under it.
      Keyboard.dismiss();
      sheetRef.current?.present();
    } else if (isPresentedRef.current) {
      sheetRef.current?.dismiss();
    }
  }, [isOpen, code]);

  const handleSheetDismiss = useCallback(() => {
    isPresentedRef.current = false;
    if (isOpenRef.current && !isDismissReportedRef.current) {
      track('sheet_dismissed', { sheet: code });
      onDismiss();
    }
    isDismissReportedRef.current = false;
    trackSheetClosed(code);
  }, [code, onDismiss]);

  const handleClosePress = () => {
    isDismissReportedRef.current = true;
    track('sheet_dismissed', { sheet: code });
    onDismiss();
  };

  return (
    <BottomSheetModal
      ref={sheetRef}
      name={code}
      onDismiss={handleSheetDismiss}
      backdropComponent={isDismissible ? Backdrop : FixedBackdrop}
      enablePanDownToClose={isDismissible}
      backgroundStyle={styles.background}
      handleStyle={styles.handle}
      handleIndicatorStyle={styles.handleIndicator}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      // A sheet taller than the screen stops below the status bar instead of running under it.
      topInset={rt.insets.top + theme.space.s12}
      overrideReduceMotion={ReduceMotion.System}
      accessible={false}
    >
      {isScrollable ? (
        <BottomSheetScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          testID={code}
        >
          <InSheetContext.Provider value>{children}</InSheetContext.Provider>
        </BottomSheetScrollView>
      ) : (
        <BottomSheetView style={styles.content} testID={code}>
          <InSheetContext.Provider value>{children}</InSheetContext.Provider>
        </BottomSheetView>
      )}
      {hasCloseButton && (
        <View style={styles.close}>
          <IconButton
            icon="close"
            size="sm"
            accessibilityLabel={t('common.a11y.close')}
            onPress={handleClosePress}
            testID={`${code}-close`}
          />
        </View>
      )}
    </BottomSheetModal>
  );
};
