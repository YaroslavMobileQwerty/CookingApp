import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { TIME_LIMITS, type TimeLimit } from '~/domain/discover/match';
import {
  chipCode,
  cuisineCode,
  difficultyCode,
  DISCOVER_DISH_TYPES,
  type DiscoverDishType,
  dishTypeCode,
  type Mood,
  MOODS,
  type NegativeChip,
  negativeChipsFor,
  negativeFromTastes,
} from '~/domain/discover/moods';
import {
  DIFFICULTIES,
  type Difficulty,
  SEARCH_CUISINES,
  type SearchCuisine,
} from '~/domain/search/filters';
import { useDiscoverSubmit } from '~/shared/hooks/useDiscoverSubmit';
import { useFilterLabel } from '~/shared/hooks/useFilterLabel';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { usePreferencesStore } from '~/shared/store/preferences';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { DiscoverHeader } from '~/widgets/DiscoverHeader';

import { DishTiles } from './sections/DishTiles';
import styles from './styles';

const SCREEN = 'C3';
// «×» leaves the flow: this screen and the entry under it.
const FLOW_SCREENS = 2;
const LAST_LIMIT = TIME_LIMITS[TIME_LIMITS.length - 1];

// C3 · шлях «Чого хочеться» (docs/06-interactions/C-search.md): dish-type tiles, «Яке», «Кухня й
// інше» (cuisine, difficulty, «не хочеться»), time; «Підібрати» → C5. The A3 restrictions are on.
export const DiscoverMoodScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const tastes = usePreferencesStore(state => state.tastes);
  const {
    dishTypes,
    moods,
    cuisines,
    difficulties,
    negative,
    timeLimitMin,
    toggleDishType,
    toggleMood,
    toggleCuisine,
    toggleDifficulty,
    toggleNegative,
    startNegative,
    setTimeLimit,
  } = useDiscoverStore();
  const { label: filterLabel, withoutLabel } = useFilterLabel();
  const submit = useDiscoverSubmit();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  // The A3 chips are fixed for this run, so turning one off keeps it in view.
  const [fromTastes] = useState(() => negativeFromTastes(tastes));

  useEffect(() => {
    startNegative(fromTastes);
  }, [fromTastes, startNegative]);

  const negativeChips = negativeChipsFor(fromTastes);
  const selectedNegative = negative ?? fromTastes;

  const goBack = useCallback(
    (method: 'button' | 'hardware') => {
      track('nav_back_tapped', { screen: SCREEN, method });
      if (router.canGoBack()) router.back();
      else router.replace('/discover');
    },
    [router],
  );

  const close = () => {
    track('discover_wizard_closed', { at: 'mood' });
    if (router.canDismiss()) router.dismiss(FLOW_SCREENS);
    else router.replace('/');
  };

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack('hardware');
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

  const toggled = (chip: string, polarity: 'positive' | 'negative', selected: boolean) =>
    track('discover_mood_toggled', { chip, polarity, selected });

  const changeDishType = (dishType: DiscoverDishType) => {
    toggled(dishTypeCode(dishType), 'positive', !dishTypes.includes(dishType));
    toggleDishType(dishType);
  };

  const changeMood = (mood: Mood) => {
    toggled(mood, 'positive', !moods.includes(mood));
    toggleMood(mood);
  };

  const changeCuisine = (cuisine: SearchCuisine) => {
    toggled(cuisineCode(cuisine), 'positive', !cuisines.includes(cuisine));
    toggleCuisine(cuisine);
  };

  const changeDifficulty = (difficulty: Difficulty) => {
    toggled(difficultyCode(difficulty), 'positive', !difficulties.includes(difficulty));
    toggleDifficulty(difficulty);
  };

  const changeNegative = (chip: NegativeChip) => {
    toggled(chipCode(chip), 'negative', !selectedNegative.includes(chip));
    toggleNegative(chip);
  };

  const changeTime = (limit: TimeLimit) => {
    if (limit === timeLimitMin) return;
    setTimeLimit(limit);
    track('discover_time_selected', { time_limit_min: limit });
  };

  const groupTitle = (title: string) => (
    <StyledText variant="meta" semibold secondary accessibilityRole="header">
      {title}
    </StyledText>
  );

  return (
    <Screen hasTopInset hasBottomInset testID="screen-C3">
      <FormScroll>
        <DiscoverHeader
          onBack={() => goBack('button')}
          onClose={close}
          path={t('discover.entry.mood')}
          title={t('discover.mood.title')}
          testID="discover-mood"
        />
        <View style={styles.group}>
          {groupTitle(t('search.sheet.dishType'))}
          <DishTiles
            tiles={DISCOVER_DISH_TYPES.map(dishType => ({
              dishType,
              label: t(`discover.mood.tags.${dishType}`),
              isSelected: dishTypes.includes(dishType),
            }))}
            onToggle={changeDishType}
          />
        </View>
        <View style={styles.group}>
          {groupTitle(t('discover.mood.kind'))}
          <View style={styles.chips}>
            {MOODS.map(mood => (
              <Chip
                key={mood}
                label={t(`discover.mood.positive.${mood}`)}
                isSelected={moods.includes(mood)}
                onPress={() => changeMood(mood)}
                testID={`discover-mood-${mood}`}
              />
            ))}
          </View>
        </View>
        <View style={styles.group}>
          {groupTitle(t('discover.time.title'))}
          <SegmentedControl<`${TimeLimit}`>
            tone="accent"
            options={TIME_LIMITS.map(limit => ({
              value: `${limit}`,
              label:
                limit === LAST_LIMIT
                  ? t('discover.time.atLeastShort', { minutes: limit })
                  : t('discover.time.minutes', { minutes: limit }),
            }))}
            selectedValue={`${timeLimitMin}`}
            onChange={value => changeTime(Number(value) as TimeLimit)}
            testID="discover-time"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: isMoreOpen }}
          onPress={() => setIsMoreOpen(open => !open)}
          style={({ pressed }) => [styles.moreToggle, pressed && styles.pressed]}
          testID="discover-mood-more"
        >
          <StyledText variant="caption" bold accent>
            {t('discover.mood.more')}
          </StyledText>
          <Icon
            name={isMoreOpen ? 'chevdown' : 'chev'}
            size={theme.metrics.iconButtonXsGlyph}
            intent="accent"
          />
        </Pressable>
        {isMoreOpen && (
          <View style={styles.more} testID="discover-mood-more-section">
            <View style={styles.group}>
              {groupTitle(t('search.sheet.cuisine'))}
              <View style={styles.chips}>
                {SEARCH_CUISINES.map(cuisine => (
                  <Chip
                    key={cuisine}
                    label={filterLabel({ filter: 'cuisine', value: cuisine })}
                    isSelected={cuisines.includes(cuisine)}
                    onPress={() => changeCuisine(cuisine)}
                    testID={`discover-cuisine-${cuisine}`}
                  />
                ))}
              </View>
            </View>
            <View style={styles.group}>
              {groupTitle(t('search.sheet.difficulty'))}
              <View style={styles.chips}>
                {DIFFICULTIES.map(difficulty => (
                  <Chip
                    key={difficulty}
                    label={filterLabel({ filter: 'difficulty', value: difficulty })}
                    isSelected={difficulties.includes(difficulty)}
                    onPress={() => changeDifficulty(difficulty)}
                    testID={`discover-difficulty-${difficulty}`}
                  />
                ))}
              </View>
            </View>
            <View style={styles.group} testID="discover-negative">
              {groupTitle(t('discover.mood.negativeTitle'))}
              <View style={styles.chips}>
                {negativeChips.map(chip => (
                  <Chip
                    key={chip}
                    label={withoutLabel(chip)}
                    tone="ink"
                    isSelected={selectedNegative.includes(chip)}
                    onPress={() => changeNegative(chip)}
                    testID={`discover-negative-${chip}`}
                  />
                ))}
              </View>
            </View>
          </View>
        )}
        <View style={styles.bottom} />
      </FormScroll>
      <View style={styles.footer}>
        <Button
          label={t('discover.submit')}
          onPress={() => submit('mood')}
          testID="discover-submit"
        />
      </View>
    </Screen>
  );
};
