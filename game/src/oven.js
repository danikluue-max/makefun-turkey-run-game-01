// Rufus Runs — the kitchen oven: a vent that glows, warns, then blasts a jet of flame.
// Jump the jet or time it. Only the kitchen stage has ovens.
import { GROUND_Y } from './config.js';

export const OVEN_WIDTH = 100;
export const OVEN_HEIGHT = 110;
const WARN_SECONDS = 0.55;
const BLAST_SECONDS = 0.85;
const IDLE_SECONDS = 1.35;

export function createOven(x, random) {
  return {
    kind: 'oven',
    x,
    y: GROUND_Y - OVEN_HEIGHT,
    width: OVEN_WIDTH,
    height: OVEN_HEIGHT,
    phase: 'idle',
    timer: random ? random.range(0, IDLE_SECONDS) : 0,
    tempF: 435,
    active: true,
  };
}

/** One step of the oven's cycle: idle -> warning glow -> blast -> idle. */
export function stepOven(oven, dt) {
  oven.timer -= dt;
  if (oven.timer > 0) return;
  if (oven.phase === 'idle') { oven.phase = 'warn'; oven.timer = WARN_SECONDS; }
  else if (oven.phase === 'warn') { oven.phase = 'blast'; oven.timer = BLAST_SECONDS; }
  else { oven.phase = 'idle'; oven.timer = IDLE_SECONDS; }
}

/** Is the oven blasting flame right now? */
export function ovenIsBlasting(oven) {
  return oven.phase === 'blast';
}

/** Is the oven warning that a blast is coming? */
export function ovenIsWarning(oven) {
  return oven.phase === 'warn';
}

/** The flame jet's box, for collisions: it rises above the oven while blasting.
 * The solid core is 60 px above the oven (flame top 170 px up): a full jump clears it,
 * but only if the jump is timed late, so the turkey is high for the whole crossing. */
export function ovenFlameBox(oven) {
  return { x: oven.x + 14, y: oven.y - 60, width: oven.width - 28, height: 60 + oven.height };
}

/** The oven's body box, for collisions when the turkey runs into it. */
export function ovenBodyBox(oven) {
  return { x: oven.x, y: oven.y, width: oven.width, height: oven.height };
}
