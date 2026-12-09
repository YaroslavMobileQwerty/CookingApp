import { useEffect, useMemo, useRef } from 'react';
import {
  BackHandler,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PanResponder,
  useWindowDimensions,
  View,
} from 'react-native';

import { IconButton } from '~/shared/ui/components/IconButton';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';

import styles from './styles';
import type { PhotoViewerProps, ViewerPhoto } from './types';

// How far a downward drag goes before it closes the viewer, in points.
const CLOSE_DRAG = 80;
// A drag counts as downward once it is clearly more vertical than sideways.
const START_DRAG = 12;

// A photo full screen on a dark ground (D3 «Фото в записі», D4 «Перегляд фото»): a swipe left or
// right turns to the next photo, a swipe down, «×» or the system back closes it. It lies over the
// screen that opened it, so the list keeps its place underneath.
export const PhotoViewer = ({
  photos,
  index,
  onIndexChange,
  onClose,
  closeLabel,
  footer,
  testID,
}: PhotoViewerProps) => {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<ViewerPhoto>>(null);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  const swipeDown = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          gesture.dy > START_DRAG && gesture.dy > Math.abs(gesture.dx) * 2,
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dy > CLOSE_DRAG) onClose();
        },
      }),
    [onClose],
  );

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < photos.length) onIndexChange(next);
  };

  return (
    <View
      style={styles.overlay}
      accessibilityViewIsModal
      testID={testID}
      {...swipeDown.panHandlers}
    >
      <View style={styles.header}>
        <IconButton
          icon="close"
          isOverPhoto
          accessibilityLabel={closeLabel}
          onPress={onClose}
          testID={testID && `${testID}-close`}
        />
      </View>
      <FlatList
        ref={listRef}
        style={styles.pages}
        data={photos}
        keyExtractor={photo => photo.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={index}
        getItemLayout={(_data, position) => ({
          length: width,
          offset: width * position,
          index: position,
        })}
        onMomentumScrollEnd={settle}
        renderItem={({ item }) => (
          <View style={styles.page(width)}>
            <CommunityPhoto
              path={item.path}
              uri={item.uri}
              size={width}
              isContained
              accessibilityLabel={item.label}
              testID={testID && `${testID}-photo-${item.id}`}
            />
          </View>
        )}
        testID={testID && `${testID}-pages`}
      />
      {footer && <View style={styles.footer}>{footer}</View>}
    </View>
  );
};
