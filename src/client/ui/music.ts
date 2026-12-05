import { sharedAudio } from './sound';

/**
 * The music bed: "Deliberate Thought" by Kevin MacLeod (incompetech.com),
 * licensed CC BY 4.0. It streams from a media element, so the whole track is
 * never decoded into memory, and plays through the sound cues' AudioContext,
 * because iOS ignores a media element's own volume. It sits well under the
 * cues and steps aside while a verdict plays.
 */
const LEVEL = 0.3;

let element: HTMLAudioElement | null = null;
let gain: GainNode | null = null;
let wanted = false;
let quiet = false;
let pauseTimer: ReturnType<typeof setTimeout> | undefined;

function setup(): boolean {
  if (element) return true;
  const ac = sharedAudio();
  if (!ac || typeof Audio === 'undefined') return false;
  element = new Audio();
  element.crossOrigin = 'anonymous';
  element.loop = true;
  element.preload = 'auto';
  element.src = `${import.meta.env.BASE_URL}music/deliberate-thought.aac`;
  gain = ac.createGain();
  gain.gain.value = 0;
  ac.createMediaElementSource(element).connect(gain).connect(ac.destination);
  document.addEventListener('visibilitychange', apply);
  return true;
}

function apply(): void {
  if (!element || !gain) return;
  const media = element;
  const now = gain.context.currentTime;
  const playing = wanted && !document.hidden;
  const level = playing && !quiet ? LEVEL : 0;
  // Fade in slowly and out quickly, so the gavel never lands on music.
  gain.gain.setTargetAtTime(level, now, level > 0 ? 0.8 : 0.15);
  clearTimeout(pauseTimer);
  if (playing && media.paused) {
    media.play().catch(() => {
      // Not allowed before a tap; the next tap tries again.
    });
  } else if (!playing && !media.paused) {
    pauseTimer = setTimeout(() => media.pause(), 800);
  }
}

/** Starts or stops the music. Browsers only start media after a tap or key press. */
export function musicOn(on: boolean): void {
  wanted = on;
  if (on && !setup()) return;
  apply();
}

/** Fades the music out while a verdict plays, and back in afterwards. */
export function musicQuiet(on: boolean): void {
  quiet = on;
  apply();
}
