import type { FinishResponse, TodayResponse } from '@shared/api';
import { courtFor } from '@shared/cases';
import { currentCase, dayFrom, next, sentence, type DayState } from '@shared/court/court';
import type { CourtContent } from '@shared/court/types';
import { browserStore, loadSettings, saveSettings, type Settings } from '../lib/storage';
import { api } from '../platform';
import { musicOn, musicQuiet } from './music';
import { playCue, preloadSounds, type Cue } from './sound';

/** Root font sizes for the three text-size settings. */
export const TEXT_SIZES = ['112.5%', '125%', '140%'] as const;

/**
 * The running game. Today's docket and the player's verdicts come from the
 * server; each verdict is sent back, and the server answers with how everyone
 * else ruled on that case.
 */
class Court {
  readonly #store = browserStore();

  status = $state<'loading' | 'ready' | 'error'>('loading');
  today = $state.raw<TodayResponse | null>(null);
  content = $state.raw<CourtContent | null>(null);
  state = $state.raw<DayState | null>(null);
  /** Community votes per case, filled in as the player rules. */
  jury = $state<Record<string, number[]>>({});
  finished = $state.raw<FinishResponse | null>(null);
  settings = $state.raw<Settings>(loadSettings(this.#store));
  menuOpen = $state(false);
  /** True while the player plays today's cases again. Replayed verdicts are not sent. */
  replaying = $state(false);
  /** The real day, kept aside during a replay. */
  #kept: DayState | null = null;
  /** True right after a verdict is given, so its consequences play; false for one loaded from the server. */
  fresh = false;
  #listening = false;

  async load(): Promise<void> {
    this.status = 'loading';
    try {
      const today = await api.today();
      this.today = today;
      this.content = courtFor(today.docket);
      this.jury = { ...today.jury };
      this.state = dayFrom(today.docket, today.verdicts);
      this.status = 'ready';
      if (this.settings.sound) preloadSounds();
      this.#startMusicOnFirstTouch();
      if (this.state.phase === 'report') void this.#finish();
    } catch (error) {
      console.error(error);
      this.status = 'error';
    }
  }

  /** Sentence the current case. Returns false if nothing changed. */
  sentence(option: number): boolean {
    if (!this.state || !this.content) return false;
    const file = currentCase(this.state, this.content);
    const judged = sentence(this.state, this.content, option);
    if (judged === this.state || !file) return false;
    this.fresh = true;
    this.state = judged;
    if (!this.settings.tipsDone) this.hideTips();
    if (this.replaying) return true;
    const loggedOut = this.today?.username === null;
    api
      .verdict({ case: file.id, option })
      .then(({ counts }) => {
        // Logged-out votes are not counted on the server; show them anyway.
        const shown = [...counts];
        if (loggedOut) shown[option] = (shown[option] ?? 0) + 1;
        this.jury[file.id] = shown;
      })
      .catch((error) => console.error(error));
    return true;
  }

  /** Play today's cases again, for fun. The first verdicts stay the ones that count. */
  replay(): void {
    if (!this.state || this.state.phase !== 'report' || this.replaying) return;
    this.#kept = this.state;
    this.replaying = true;
    this.state = dayFrom(this.state.day, []);
  }

  /** Back to the result card of the real day. */
  endReplay(): void {
    if (!this.replaying || !this.#kept) return;
    this.state = this.#kept;
    this.#kept = null;
    this.replaying = false;
  }

  next(): void {
    if (!this.state) return;
    const moved = next(this.state);
    if (moved === this.state) return;
    if (moved.phase === 'report' && this.replaying) return this.endReplay();
    this.state = moved;
    if (moved.phase === 'report') void this.#finish();
  }

  async #finish(): Promise<void> {
    try {
      this.finished = await api.finish();
    } catch (error) {
      console.error(error);
    }
  }

  setTextSize(textSize: Settings['textSize']): void {
    this.#setSettings({ ...this.settings, textSize });
  }

  setSound(sound: boolean): void {
    this.#setSettings({ ...this.settings, sound });
    if (sound) this.cue('select');
    this.#syncMusic();
  }

  setMusic(music: boolean): void {
    this.#setSettings({ ...this.settings, music });
    this.#syncMusic();
  }

  /** The music steps aside while a verdict plays. */
  quietMusic(quiet: boolean): void {
    musicQuiet(quiet);
  }

  #syncMusic(): void {
    musicOn(this.settings.sound && this.settings.music);
  }

  /** Browsers start sound only after a tap or key press, so the music waits for the first one. */
  #startMusicOnFirstTouch(): void {
    if (this.#listening || typeof window === 'undefined') return;
    this.#listening = true;
    const start = (): void => {
      window.removeEventListener('pointerdown', start, true);
      window.removeEventListener('keydown', start, true);
      this.#syncMusic();
    };
    window.addEventListener('pointerdown', start, true);
    window.addEventListener('keydown', start, true);
  }

  hideTips(): void {
    this.#setSettings({ ...this.settings, tipsDone: true });
  }

  cue(cue: Cue): void {
    if (this.settings.sound) playCue(cue);
  }

  #setSettings(settings: Settings): void {
    this.settings = settings;
    saveSettings(this.#store, settings);
  }
}

export const court = new Court();
