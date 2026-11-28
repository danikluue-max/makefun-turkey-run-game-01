// Rufus Runs — the screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh world for a fixed time, steered by a
// simple autopilot (jump the fence ahead, slide under the branch, step away from a falling
// knife, chase the nearest corn), so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { GROUND_Y, RUN_LENGTH_M, STEP } from './config.js';
import { createWorld, EVENT_ESCAPED, EVENT_OVER, resetWorld, runSpeed, stepWorld } from './world.js';
import { createRandom } from './random.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 88.8; // staged at the densest frame (seed 26): turkey near jump apex,
// a falling knife + a warning 435F oven + golden corn in frame, Otis 7 m behind.
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** What the autopilot sees ahead: the nearest threat the turkey must clear. */
function threatAhead(world) {
  const t = world.turkey;
  const ahead = [];
  for (const o of world.obstacles) {
    if (!o.active) continue;
    const dx = o.x - t.x;
    if (dx > -20 && dx < 420) ahead.push({ kind: o.kind, dx, low: !!o.low, x: o.x });
  }
  for (const oven of world.ovens) {
    if (!oven.active) continue;
    const dx = oven.x - t.x;
    if (dx > -40 && dx < 420) ahead.push({ kind: 'oven', dx, x: oven.x });
  }
  // A stuck knife is a fence on the ground: the turkey must jump it too.
  for (const k of world.knives) {
    if (!k.active || k.stuck <= 0) continue;
    const dx = k.x - t.x;
    if (dx > -20 && dx < 420) ahead.push({ kind: 'knife', dx, x: k.x });
  }
  ahead.sort((a, b) => a.dx - b.dx);
  return ahead[0] || null;
}

/** How fast a threat ahead is closing on the turkey, in px/s.
 * While the turkey is airborne he holds his line, so the closing speed is the
 * scroll speed alone — the number the jump was timed against. */
function closingSpeed(world) {
  return runSpeed(world) * 42;
}

/** Seconds until the threat reaches the turkey; Infinity when it never does. */
function timeToImpact(world, threat) {
  const closing = closingSpeed(world);
  if (closing <= 0) return Infinity;
  return Math.max(0, threat.dx) / closing;
}

/** The nearest falling knife whose landing spot is close to the turkey.
 * The landing spot is predicted from the fall (the knife falls ~620 px/s while the
 * world scrolls ~360 px/s), so the turkey starts moving the moment the knife is
 * thrown, not when it is already overhead. */
function knifeThreat(world) {
  const t = world.turkey;
  const centre = t.x + t.width / 2;
  for (const k of world.knives) {
    if (!k.active || k.stuck > 0) continue;
    const fallLeft = 600 - k.height - k.y;
    if (fallLeft <= 0) continue;
    const timeToLand = fallLeft / k.speed;
    const landingX = k.x + k.width / 2 - 360 * timeToLand;
    if (Math.abs(landingX - centre) < 110) return { knife: k, landingX };
  }
  return null;
}

/** Any obstacle or oven arriving within `seconds` — the corn jump must not start into one. */
function clearAhead(world, seconds) {
  const t = world.turkey;
  for (const o of world.obstacles) {
    if (!o.active) continue;
    const dx = o.x - t.x;
    if (dx > -20 && timeToImpact(world, { dx }) < seconds) return false;
  }
  for (const oven of world.ovens) {
    if (!oven.active) continue;
    const dx = oven.x - t.x;
    if (dx > -40 && timeToImpact(world, { dx }) < seconds) return false;
  }
  return true;
}

/** Steer the turkey: jump, slide, dodge, chase corn, dash when Otis is close.
 * Jumps and slides are timed by time-to-impact, not distance: the turkey's own
 * sideways drift changes how fast a fence closes on him. Exported for tests. */
export function autopilot(world) {
  const t = world.turkey;
  const actions = { jump: false, slide: false, dash: false, hide: false };
  let move = 0;
  const knife = knifeThreat(world);
  if (knife) move = knife.landingX < t.x + t.width / 2 ? 1 : -1;
  const threat = threatAhead(world);
  if (threat) {
    const impact = timeToImpact(world, threat);
    if (threat.low) {
      if (impact < 0.5) actions.slide = true;
    } else if (threat.kind === 'oven') {
      // The flame's leading edge reaches the turkey before the oven body does, so
      // the jump is timed like a fence: early enough to be high when the flame arrives.
      if (impact < 0.45 && t.grounded) actions.jump = true;
    } else if (impact < 0.5 && t.grounded) {
      actions.jump = true;
    }
  }
  // Chase the nearest corn only when the way ahead is clear: never jump for corn
  // into a fence that is already on its way.
  if (!threat && !knife) {
    let corn = null;
    for (const p of world.pickups) {
      if (p.active && (corn === null || p.x < corn.x)) corn = p;
    }
    if (corn) {
      const centre = t.x + t.width / 2;
      if (corn.x + 17 > centre + 14) move = 1;
      else if (corn.x + 17 < centre - 14) move = -1;
      if (corn.y < GROUND_Y - 120 && t.grounded && clearAhead(world, 1.2)) actions.jump = true;
    }
  }
  if (world.farmer.gap < 7 && t.dashCharges > 0) actions.dash = true;
  return { move, actions };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) stepWorld(world, 0, {}, STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // A mid-run kitchen scene: Otis close behind, oven and knife in frame.
    world.farmer.gap = 11;
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      const { move, actions } = autopilot(world);
      const events = stepWorld(world, move, actions, STEP);
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
    }
    const over = world.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  // End: play it out to the forest gate. A good autopilot escapes; a hurried one is caught.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const { move, actions } = autopilot(world);
    const events = stepWorld(world, move, actions, STEP);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
  }
  return { screen: SCREEN_OVER, best: world.score };
}

/** A fresh world for a shot, seeded so the same seed always stages the same scene. */
export function shotWorld(seed) {
  return createWorld(createRandom(seed >>> 0));
}
