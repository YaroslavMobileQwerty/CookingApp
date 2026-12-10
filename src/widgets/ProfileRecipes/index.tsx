import { useWindowDimensions, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { ProfileRecipesProps, ProfileTab } from './types';

const TABS: readonly ProfileTab[] = ['recipes', 'photos'];
const SKELETON_ROWS = 3;
const PHOTO_COLUMNS = 3;

// I1 / I2 «Рецепти / Фото»: the person's public recipes as cards, and the photos of dishes they
// cooked and showed, three to a row. The profiles lay it out across the screen's 20 pt margins.
export const ProfileRecipes = ({
  tab,
  tabLabels,
  onTabChange,
  recipes,
  emptyText,
  isLoading = false,
  onRecipePress,
  photos = [],
  isPhotosLoading = false,
  onPhotoPress,
  testID,
}: ProfileRecipesProps) => {
  const { theme } = useUnistyles();
  const { width } = useWindowDimensions();
  const isRecipes = tab === 'recipes';
  const count = isRecipes ? recipes.length : photos.length;
  const gap = theme.space.s4;
  const tile = Math.floor(
    (width - theme.space.s20 * 2 - gap * (PHOTO_COLUMNS - 1)) / PHOTO_COLUMNS,
  );

  return (
    <View style={styles.root} testID={testID}>
      <SegmentedControl
        options={TABS.map(value => ({ value, label: tabLabels[value] }))}
        selectedValue={tab}
        onChange={onTabChange}
        testID={testID && `${testID}-tabs`}
      />
      {(isRecipes ? isLoading : isPhotosLoading) ? (
        <View style={styles.skeleton}>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} height={theme.metrics.listItem} />
          ))}
        </View>
      ) : count === 0 ? (
        <StyledText variant="body" secondary isCentered testID={testID && `${testID}-empty`}>
          {emptyText}
        </StyledText>
      ) : !isRecipes ? (
        <View style={styles.grid}>
          {photos.map(photo => (
            <CommunityPhoto
              key={photo.id}
              path={photo.path}
              size={tile}
              onPress={onPhotoPress ? () => onPhotoPress(photo) : undefined}
              accessibilityLabel={photo.label}
              testID={testID && `${testID}-photo-${photo.id}`}
            />
          ))}
        </View>
      ) : (
        <View>
          {recipes.map((item, index) => (
            <RecipeCard
              key={item.id}
              title={item.title}
              meta={item.meta}
              parallel={item.parallel}
              process={item.process}
              coverPhoto={item.coverPhoto}
              coverBlurhash={item.coverBlurhash}
              hasDivider={index > 0}
              onPress={() => onRecipePress(item.id, index)}
              testID={testID && `${testID}-recipe-${item.id}`}
            />
          ))}
        </View>
      )}
    </View>
  );
};
