# Agent instructions

A cooking app built on React Native + Expo. Its reason to exist is **parallel cooking**: one
step on screen at a time, several timers running at once in a pinned block. Smoothness and
simplicity are the product's two rules.

Documentation is written in Ukrainian. Code, identifiers, comments, commit messages and these
rules are in English. User-facing copy is Ukrainian first (`uk.json`); the first release also
ships English, German and Brazilian Portuguese. iOS and Android ship together.

## Sources of truth

Read the one that governs your task before writing code. When two disagree, the higher row wins.

| Question | Source |
|---|---|
| What does this control do? What event fires? | `docs/06-interactions/<group>.md` |
| What is on this screen, which states? | `docs/03-screens.md` |
| Which event names and properties exist? | `docs/07-analytics.md` |
| How does it look: colors, type, spacing, motion? | `docs/09-design-system.md` |
| Where does this code go, how is it named? | `docs/08-project-structure.md` |
| Data model, cooking engine, stack | `docs/02-architecture.md` |
| What is decided, what is still open? | `docs/05-open-questions.md` |
| Why the product exists, scope, phases | `docs/01-product.md` |
| What to build next, in what order, what blocks it | `docs/10-implementation-plan.md` |

Topic rules live in `.cursor/rules/`. Read the ones your task touches:

| Rule | Read before |
|---|---|
| `product-model.mdc` | any change a user can see |
| `architecture.mdc` | creating or moving a file |
| `component-structure.mdc` | writing a component |
| `react-native.mdc` | writing UI, tests, or touching native config |
| `styling.mdc`, `theme-only.mdc` | writing a `styles.ts` |
| `forms-sheets-icons.mdc` | inputs, bottom sheets, icons |
| `cooking-engine.mdc` | anything under cooking mode, timers, notifications |
| `analytics.mdc` | adding or changing an event |
| `motion-haptics-sound.mdc` | animation, haptics, sound |
| `data-offline.mdc` | stores, queries, sync, offline behaviour |
| `code-quality.mdc` | always |

## Workflow for every task

1. **Find the behaviour.** Open the screen in `docs/06-interactions/`. Implement exactly the
   rows you find. Cite the screen code and the row you followed in your reply (`F2 · «Готово»`).
2. **If the docs are silent, stop and ask.** Absence means the product does not do that. Do not
   invent copy, limits, empty states, extra steps, or events. Rows marked **(припущення)** are
   provisional: implement them, and say in your reply that they are unconfirmed.
3. **Place the code** by `architecture.mdc`. Reuse a kit component or widget before writing one.
4. **Wire the event** from the same table row, typed through `track`.
5. **Write the test** next to the code.
6. **Verify** and read the output:
   ```sh
   npm run typecheck
   npm run lint
   npm test
   npm run docs:events
   ```
7. **Report honestly**: what was done, what was not, what could not be checked.

A behaviour change that is not yet in `docs/06-interactions/` ships together with the doc edit,
in the same commit, after the user agreed to it. Then run
`node scripts/docs/build-event-catalog.mjs` to regenerate the event catalogue.

## Hard rules

These are never traded for speed.

- **Cooking mode never depends on the network.** Nothing under `CookingScreens`, the cooking
  store, or `domain/cooking` may await a request.
- **Timers are timestamps.** Store `endsAt`; derive remaining time from `now`. Never count down
  in state, never keep a `setInterval` per timer.
- **A session change goes through a `cookingSession` store action**, whichever control triggered
  it. Components never mutate session state or schedule notifications themselves.
- **No color, spacing, radius, or font value outside the theme.** No inline style objects.
- **Every user-facing string comes from i18n.** A literal string in JSX is a bug.
- **Every event name comes from `AnalyticsEvents`.** No personal data in properties.
- **Imports flow `app → screens → widgets → shared`, all may import `domain`.** Never upward,
  never sideways. No `features/` folder.
- **Native changes go through a config plugin.** Never hand-edit `ios/` or `android/`.
- **AI keys and service keys stay on the server.**
- **Do not add a dependency, a kit component, a theme token group, or a new layer without
  asking.**

## Definition of done

- Behaviour matches the interaction table row for row, including disabled and error states.
- States from `docs/03-screens.md` exist: loading, empty, error, offline where listed.
- Events fire with the documented properties; a test asserts the main ones.
- No raw values in styles; touch targets are at least 44 pt; pressables have
  `accessibilityRole` and a label.
- Works with Reduce Motion on and at 130 % text size.
- Works on iOS and Android. A feature that exists on one platform only (Live Activity, the
  Android ongoing notification) is listed as such in `docs/06-interactions/F-cooking.md`.
- Every new string has a key in every file under `locales/`, and the layout holds with the
  longest translation.
- Typecheck, lint, tests and `docs:events` pass, and the output was read.

## Product vocabulary

Use these terms in code and copy; do not coin synonyms.

| Term | Meaning | In code |
|---|---|---|
| Крок | One instruction of a recipe | `Step` |
| Таймер | A running step with a duration, shown in the timers block | derived from `Step` + `endsAt` |
| Блок таймерів | Pinned area with timer cards or chips | `TimersBlock` |
| Картка / «таблетка» | Expanded round timer / collapsed pill | `TimerCard` / `TimerChip` |
| Доріжка | Cookware or zone a step happens on | `Track` |
| Сесія готування | One cooking run of one to three recipes | `CookingSession` |
| Страва | One recipe inside a cooking session | `session.recipes[i]` |
| Чорнило страви | The colour that marks a dish's steps and timers | `theme.colors.recipe.*` |
| Зошит | Edits and notes on top of someone's recipe | `notebook`, fork |
| Книга | The user's own, saved and rewritten recipes | `book` |
| «Не знаю, що хочу» | Product-based recipe finder | `discover` |
| Шторка | Bottom sheet | `…Sheet` |
