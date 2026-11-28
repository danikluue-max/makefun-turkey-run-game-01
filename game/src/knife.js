// Rufus Runs — the carving knife: it falls from the sky at a marked spot.
// Watch the shadow, move away, and never stand under the glint.
import { GROUND_Y } from './config.js';

export const KNIFE_WIDTH = 26;
export const KNIFE_HEIGHT = 90;
const FALL_SPEED = 620;
const STUCK_SECONDS = 0.9;

export function createKnife(x, random) {
  return {
    kind: 'knife',
    x,
    y: -KNIFE_HEIGHT,
    width: KNIFE_WIDTH,
    height: KNIFE_HEIGHT,
    speed: FALL_SPEED * (random ? random.range(0.9, 1.25) : 1),
    stuck: 0,
    active: true,
  };
}

/** One step: the knife falls, sticks in the ground, then fades. */
export function stepKnife(knife, dt) {
  if (knife.stuck > 0) {
    knife.stuck -= dt;
    if (knife.stuck <= 0) knife.active = false;
    return;
  }
  knife.y += knife.speed * dt;
  if (knife.y + knife.height >= GROUND_Y) {
    knife.y = GROUND_Y - knife.height;
    knife.stuck = STUCK_SECONDS;
  }
}

/** Is the knife still falling (a threat from above)? */
export function knifeIsFalling(knife) {
  return knife.stuck <= 0 && knife.active;
}

/** The knife's box, for collisions. */
export function knifeBox(knife) {
  return { x: knife.x, y: knife.y, width: knife.width, height: knife.height };
}
