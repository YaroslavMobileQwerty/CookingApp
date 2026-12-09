import { getLocales } from 'expo-localization';
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, View } from 'react-native';

import {
  ALLERGEN_OPTIONS,
  AVOIDED_OPTIONS,
  CUISINE_OPTIONS,
  DIET_OPTIONS,
  EDIT_TASTE_QUESTIONS,
  EQUIPMENT_OPTIONS,
  MAX_BURNERS,
  MAX_CUSTOM_AVOIDED_LENGTH,
  MIN_BURNERS,
  TASTE_QUESTIONS,
  type TasteQuestion,
  UNIT_SYSTEMS,
} from '~/domain/tastes/options';
import {
  addCustomAvoided,
  changedQuestions,
  clampBurners,
  selectedCount,
  type Tastes,
  toggleOption,
  unitsForRegion,
} from '~/domain/tastes/tastes';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { usePreferencesStore } from '~/shared/store/preferences';
import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { IconButton } from '~/shared/ui/components/IconButton';
import { ListItem } from '~/shared/ui/components/ListItem';
import { Screen } from '~/shared/ui/components/Screen';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toggle } from '~/shared/ui/components/Toggle';

import { AddOwnChip } from './sections/AddOwnChip';
import { ChipGroup } from './sections/ChipGroup';
import { QuestionProgress } from './sections/QuestionProgress';
import { UnitOption } from './sections/UnitOption';
import styles from './styles';

const SCREEN_CODE = 'A3';
// `option` of `tastes_option_toggled` for a product typed into «Додати своє»: the text itself
// stays on the device.
const CUSTOM_OPTION = 'custom';
// `option` of `tastes_option_toggled` for the «немає обмежень» chip.
const NO_DIET = 'none';

type Outcome = 'answered' | 'skipped';

// A3 · Смаки та кухня (docs/06-interactions/A-entry.md): four questions, one per page.
// In onboarding answers are kept on the device at once. Opened from I1 (`/tastes?mode=edit`) the
// answers are a draft until «Зберегти», there is no «Пропустити», and the units are not asked:
// I5 «Одиниці та мова» edits them.
export const TastesScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isEditing = mode === 'edit';
  const storedTastes = usePreferencesStore(state => state.tastes);
  const storeTastes = usePreferencesStore(state => state.setTastes);
  const [draft, setDraft] = useState(storedTastes);
  const tastes = isEditing ? draft : storedTastes;
  const setTastes = isEditing ? setDraft : storeTastes;
  const isLinked = useAuthStore(state => state.user?.isAnonymous === false);
  const [page, setPage] = useState(0);
  const questions = isEditing ? EDIT_TASTE_QUESTIONS : TASTE_QUESTIONS;
  const lastPage = questions.length - 1;
  const outcomes = useRef(new Map<TasteQuestion, Outcome>());

  const question: TasteQuestion = questions[page] ?? 'diet';
  const regionUnits = unitsForRegion(getLocales()[0]?.measurementSystem);
  const units = tastes.units ?? regionUnits;

  // Back from a later question goes to the previous one, so the edge swipe that would leave the
  // screen is on only for the first question.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: page === 0 });
  }, [navigation, page]);

  const goBack = useCallback(() => {
    if (page > 0) setPage(page - 1);
    // Unsaved edits are dropped on the way back to I1.
    else if (isEditing) router.dismissTo('/profile');
    else router.back();
  }, [isEditing, page, router]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        track('nav_back_tapped', { screen: SCREEN_CODE, method: 'hardware' });
        goBack();
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

  const change = (next: Tastes, option: string, selected: boolean) => {
    setTastes(next);
    track('tastes_option_toggled', { question, option, selected });
  };

  const leavePage = (outcome: Outcome) => {
    outcomes.current.set(question, outcome);
    if (page < lastPage) {
      setPage(page + 1);
      return;
    }
    const answered = [...outcomes.current.values()].filter(value => value === 'answered').length;
    track('tastes_completed', {
      answered_count: answered,
      skipped_count: TASTE_QUESTIONS.length - answered,
    });
    // A linked account needs no sign-in; the anonymous one is offered it.
    if (isLinked) router.dismissTo('/');
    else router.push('/sign-in');
  };

  const handleNext = () => {
    // Editing walks the pages without the onboarding funnel events.
    if (isEditing) {
      setPage(page + 1);
      return;
    }
    if (question === 'units' && tastes.units === null) setTastes({ ...tastes, units });
    track('tastes_question_answered', {
      question,
      selected_count: selectedCount(tastes, question),
    });
    leavePage('answered');
  };

  const handleSave = () => {
    const saved = { ...tastes, units: tastes.units ?? units };
    track('tastes_updated', { changed_questions: changedQuestions(storedTastes, saved) });
    storeTastes(saved);
    // I1 shows «Збережено» for this save.
    router.dismissTo({ pathname: '/profile', params: { saved: String(Date.now()) } });
  };

  const handleSkip = () => {
    track('tastes_question_skipped', { question });
    leavePage('skipped');
  };

  const handleBack = () => {
    track('nav_back_tapped', { screen: SCREEN_CODE, method: 'button' });
    goBack();
  };

  const label = (option: string) =>
    t(`entry.tastes.options.${option}` as 'entry.tastes.options.oven');

  const chipItems = <Option extends string>(
    options: readonly Option[],
    selected: readonly Option[],
  ) =>
    options.map(option => ({
      key: option,
      label: label(option),
      isSelected: selected.includes(option),
    }));

  // «немає обмежень» leads the diet chips and is on while no diet is chosen, so it is the default.
  // Tapping it clears the diet; any diet chip turns it off by being chosen.
  const renderDiet = () => (
    <ChipGroup
      title={t('entry.tastes.diet.group')}
      items={[
        { key: NO_DIET, label: t('entry.tastes.diet.none'), isSelected: tastes.diet.length === 0 },
        ...chipItems(DIET_OPTIONS, tastes.diet),
      ]}
      onToggle={key => {
        if (key === NO_DIET) {
          if (tastes.diet.length > 0) change({ ...tastes, diet: [] }, NO_DIET, true);
          return;
        }
        const option = DIET_OPTIONS.find(item => item === key);
        if (option)
          change(
            { ...tastes, diet: toggleOption(tastes.diet, option) },
            option,
            !tastes.diet.includes(option),
          );
      }}
    />
  );

  const renderCuisines = () => (
    <>
      <ChipGroup
        title={t('entry.tastes.cuisines.favourites')}
        items={chipItems(CUISINE_OPTIONS, tastes.cuisines)}
        onToggle={key => {
          const option = CUISINE_OPTIONS.find(item => item === key);
          if (option)
            change(
              { ...tastes, cuisines: toggleOption(tastes.cuisines, option) },
              option,
              !tastes.cuisines.includes(option),
            );
        }}
      />
      <ChipGroup
        title={t('entry.tastes.cuisines.avoided')}
        tone="ink"
        items={[
          ...chipItems(AVOIDED_OPTIONS, tastes.avoided),
          ...tastes.avoidedCustom.map(name => ({
            key: `${CUSTOM_OPTION}:${name}`,
            label: name,
            isSelected: true,
          })),
        ]}
        onToggle={key => {
          const option = AVOIDED_OPTIONS.find(item => item === key);
          if (option) {
            change(
              { ...tastes, avoided: toggleOption(tastes.avoided, option) },
              option,
              !tastes.avoided.includes(option),
            );
            return;
          }
          // A typed product is removed when its chip is turned off.
          const name = key.slice(CUSTOM_OPTION.length + 1);
          change(
            { ...tastes, avoidedCustom: tastes.avoidedCustom.filter(item => item !== name) },
            CUSTOM_OPTION,
            false,
          );
        }}
      >
        <AddOwnChip
          label={t('entry.tastes.cuisines.addOwn')}
          placeholder={t('entry.tastes.cuisines.addOwnPlaceholder')}
          maxLength={MAX_CUSTOM_AVOIDED_LENGTH}
          onAdd={text => {
            const avoidedCustom = addCustomAvoided(tastes.avoidedCustom, text);
            if (avoidedCustom.length > tastes.avoidedCustom.length)
              change({ ...tastes, avoidedCustom }, CUSTOM_OPTION, true);
          }}
        />
      </ChipGroup>
      <ChipGroup
        title={t('entry.tastes.cuisines.allergens')}
        items={chipItems(ALLERGEN_OPTIONS, tastes.allergens)}
        onToggle={key => {
          const option = ALLERGEN_OPTIONS.find(item => item === key);
          if (option)
            change(
              { ...tastes, allergens: toggleOption(tastes.allergens, option) },
              option,
              !tastes.allergens.includes(option),
            );
        }}
      />
    </>
  );

  const changeBurners = (burners: number) => {
    const next = clampBurners(burners);
    if (next !== tastes.burners) change({ ...tastes, burners: next }, `burners_${next}`, true);
  };

  const renderEquipment = () => (
    <>
      <Card>
        <View style={styles.burners}>
          <StyledText variant="bodyLg" semibold>
            {t('entry.tastes.equipment.burners')}
          </StyledText>
          <Stepper
            value={String(tastes.burners)}
            caption={t('entry.tastes.equipment.burnersUnit', { count: tastes.burners })}
            onDecrease={() => changeBurners(tastes.burners - 1)}
            onIncrease={() => changeBurners(tastes.burners + 1)}
            canDecrease={tastes.burners > MIN_BURNERS}
            canIncrease={tastes.burners < MAX_BURNERS}
            testID="tastes-burners"
          />
        </View>
      </Card>
      <View>
        {EQUIPMENT_OPTIONS.map(option => {
          const isOn = tastes.equipment.includes(option);
          return (
            <ListItem
              key={option}
              title={label(option)}
              hasDivider
              trailing={
                <Toggle
                  isOn={isOn}
                  accessibilityLabel={label(option)}
                  onToggle={() =>
                    change(
                      { ...tastes, equipment: toggleOption(tastes.equipment, option) },
                      option,
                      !isOn,
                    )
                  }
                  testID={`toggle-${option}`}
                />
              }
            />
          );
        })}
      </View>
    </>
  );

  const renderUnits = () => (
    <View style={styles.units} accessibilityRole="radiogroup">
      {UNIT_SYSTEMS.map(system => (
        <UnitOption
          key={system}
          title={t(`entry.tastes.units.${system}`)}
          examples={t(`entry.tastes.units.${system}Examples`)}
          isSelected={units === system}
          onSelect={() => {
            if (tastes.units !== system) change({ ...tastes, units: system }, system, true);
          }}
          testID={`units-${system}`}
        />
      ))}
    </View>
  );

  const pages: Record<TasteQuestion, () => React.ReactNode> = {
    diet: renderDiet,
    cuisines: renderCuisines,
    equipment: renderEquipment,
    units: renderUnits,
  };

  return (
    <Screen hasBottomInset testID="screen-A3">
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <IconButton
            icon="back"
            accessibilityLabel={t('common.a11y.back')}
            onPress={handleBack}
            testID="tastes-back"
          />
          {!isEditing && (
            <Button
              label={t('entry.tastes.skip')}
              onPress={handleSkip}
              variant="ghost"
              size="md"
              testID="tastes-skip"
            />
          )}
        </View>
        <QuestionProgress
          total={questions.length}
          current={page}
          accessibilityLabel={t('entry.tastes.progress', {
            current: page + 1,
            total: questions.length,
          })}
        />
      </View>
      <FormScroll testID={`tastes-${question}`}>
        <View style={styles.intro}>
          <StyledText variant="titleLg" accessibilityRole="header">
            {t(`entry.tastes.${question}.title`)}
          </StyledText>
          <StyledText variant="body" secondary>
            {t(`entry.tastes.${question}.subtitle`)}
          </StyledText>
        </View>
        {pages[question]()}
      </FormScroll>
      <View style={styles.footer}>
        {isEditing && page === lastPage ? (
          <Button label={t('entry.tastes.save')} onPress={handleSave} testID="tastes-save" />
        ) : (
          <Button label={t('entry.tastes.next')} onPress={handleNext} testID="tastes-next" />
        )}
      </View>
    </Screen>
  );
};
