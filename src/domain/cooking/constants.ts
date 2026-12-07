// Every timing constant of cooking mode (docs/06-interactions/F-cooking.md, «Константи часу»).
// Components and the store read them from here; no literal durations elsewhere.

// Auto-advance to the next step after «Готово».
export const AUTO_ADVANCE_MS = 350;
// Auto-advance after a timer starts.
export const AUTO_ADVANCE_AFTER_TIMER_MS = 1700;
// The icon flying from the step into the timers block.
export const ICON_FLY_MS = 550;
// A new timer card appearing in the block.
export const TIMER_CARD_APPEAR_MS = 700;
// The block collapses this long after an acknowledgement, if nothing else rings.
export const COLLAPSE_AFTER_ACK_MS = 1400;
// A manual scroll this far collapses the expanded block.
export const COLLAPSE_SCROLL_PT = 80;
// Pulse period of a ringing timer.
export const RINGING_PULSE_MS = 800;
// «+1 хв» / «−1 хв» and «Ще хвилину».
export const ADJUST_STEP_SEC = 60;
// A timer cannot be shortened below this.
export const MIN_TIMER_SEC = 10;
// A reminder hint («помішай») stays on the card this long (F2 · «Нагадування»).
export const REMINDER_HINT_MS = 20_000;
// Timer cards per row of the block.
export const TIMER_COLUMNS = 3;
// Up to three dishes in one session.
export const MAX_RECIPES = 3;

// Planner estimate for a hands-on step without a timer («ріжемо цибулю»). Unconfirmed: the docs
// give no duration for steps without a timer.
export const ACTIVE_STEP_ESTIMATE_SEC = 120;

// One full sway of a running process icon (plan 1.6, ProcessAnimation). Unconfirmed: the
// prototype sways at this pace, the docs give no number.
export const PROCESS_SWAY_MS = 2400;
