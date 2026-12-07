import type { ProcessGroup } from './process';

// I5 · the cooking switches (docs/06-interactions/I-people.md). Every one is on by default.
export interface CookingSettings {
  // «Звук таймерів»: off — no timer plays a sound; vibration and the button stay.
  timerSound: boolean;
  // «Звуки за процесами»: a sound per process group.
  processSounds: Record<ProcessGroup, boolean>;
  // «Повторювати, доки не підтверджу»: off — sound and vibration play once.
  repeatAlarm: boolean;
  // «Звук у беззвучному режимі».
  soundInSilent: boolean;
  // «Вібрація»: both the haptic feedback and the phone's vibration with the alarm.
  vibration: boolean;
  // «Не гасити екран під час готування».
  keepAwake: boolean;
  // I5 «Сповіщення» → «Таймери й нагадування»: off — no system notification for a timer or a
  // reminder; the alarm in the app still rings.
  timerNotifications: boolean;
}

export type CookingSettingKey = Exclude<keyof CookingSettings, 'processSounds'>;

export const DEFAULT_COOKING_SETTINGS: CookingSettings = {
  timerSound: true,
  processSounds: { pot: true, pan: true, oven: true, kettle: true, other: true },
  repeatAlarm: true,
  soundInSilent: true,
  vibration: true,
  keepAwake: true,
  timerNotifications: true,
};
