import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import type { ProcessGroup } from '~/domain/cooking/process';
import { reportError } from '~/shared/services/crashReporting';

// Timer alarms in the app (F4). Each process group has its own sound; several ringing timers
// play theirs in turn, round and round, until the last one is acknowledged. Nothing here throws.
// The files are CC0 excerpts from Freesound; sources in assets/sounds/README.md (question 20).

const SOURCES: Record<ProcessGroup | 'reminder', number> = {
  pot: require('../../../../assets/sounds/alarm-pot.wav'),
  pan: require('../../../../assets/sounds/alarm-pan.wav'),
  oven: require('../../../../assets/sounds/alarm-oven.wav'),
  kettle: require('../../../../assets/sounds/alarm-kettle.wav'),
  other: require('../../../../assets/sounds/alarm-other.wav'),
  reminder: require('../../../../assets/sounds/reminder.wav'),
};

// A pause between two alarm sounds of the queue.
const QUEUE_GAP_MS = 400;

let player: AudioPlayer | null = null;
let queue: ProcessGroup[] = [];
let queueIndex = 0;
let repeat = true;
let nextTimeout: ReturnType<typeof setTimeout> | null = null;
let subscription: { remove: () => void } | null = null;

const getPlayer = (): AudioPlayer => {
  player ??= createAudioPlayer(null);
  return player;
};

const clearNext = () => {
  if (nextTimeout) clearTimeout(nextTimeout);
  nextTimeout = null;
  subscription?.remove();
  subscription = null;
};

const playAt = (index: number) => {
  const group = queue[index];
  if (!group) return;
  try {
    const current = getPlayer();
    current.replace(SOURCES[group]);
    current.seekTo(0);
    current.play();
    subscription = current.addListener('playbackStatusUpdate', status => {
      if (!status.didJustFinish) return;
      subscription?.remove();
      subscription = null;
      const isLast = index + 1 >= queue.length;
      if (isLast && !repeat) return;
      queueIndex = isLast ? 0 : index + 1;
      nextTimeout = setTimeout(() => playAt(queueIndex), QUEUE_GAP_MS);
    });
  } catch (error) {
    reportError(error, 'sound.play');
  }
};

// Whether the alarm plays with the phone's silent switch on (I5 · «Звук у беззвучному режимі»).
export const configureSilentMode = async (playsInSilentMode: boolean): Promise<void> => {
  try {
    await setAudioModeAsync({ playsInSilentMode, interruptionMode: 'duckOthers' });
  } catch (error) {
    reportError(error, 'sound.mode');
  }
};

// The groups of the timers ringing now, in ring order. An empty list stops the alarm; the same
// list again keeps the current sound playing.
export const setAlarmQueue = (groups: readonly ProcessGroup[], options: { repeat: boolean }) => {
  repeat = options.repeat;
  const same = groups.length === queue.length && groups.every((group, i) => group === queue[i]);
  if (same) return;
  const wasPlaying = queue.length > 0;
  queue = [...groups];
  if (queue.length === 0) {
    stopAlarm();
    return;
  }
  if (!wasPlaying) {
    queueIndex = 0;
    clearNext();
    playAt(0);
    return;
  }
  // The current sound finishes; the queue it continues with is the new one.
  if (queueIndex >= queue.length) queueIndex = 0;
};

export const stopAlarm = () => {
  queue = [];
  queueIndex = 0;
  clearNext();
  try {
    player?.pause();
  } catch (error) {
    reportError(error, 'sound.stop');
  }
};

// One short sound for a reminder («помішай») or a preview in I5.
export const playOnce = (sound: ProcessGroup | 'reminder') => {
  if (queue.length > 0) return;
  try {
    const current = getPlayer();
    clearNext();
    current.replace(SOURCES[sound]);
    current.seekTo(0);
    current.play();
  } catch (error) {
    reportError(error, 'sound.once');
  }
};
