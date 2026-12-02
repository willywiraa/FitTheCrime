import type { SceneId } from '@shared/court/types';

/**
 * How long each punishment scene is written to last, in scene seconds, before
 * the crowd reacts. Beat times and the scenes' CSS are in these seconds too.
 */
export const SCENE_LENGTH: Readonly<Record<SceneId, number>> = {
  prison: 3.6,
  seize: 4,
  service: 3.9,
  ban: 3.9,
  repay: 3.6,
  chance: 3.8,
};

/** Scenes play slower than they are written, so each moment has time to land. */
export const SCENE_SPEED = 0.65;

/** How long a scene really takes on screen, in seconds. */
export function sceneSeconds(scene: SceneId): number {
  return SCENE_LENGTH[scene] / SCENE_SPEED;
}
