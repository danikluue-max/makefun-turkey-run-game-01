// Rufus Runs — the turkey himself: run, jump, slide, dash and hide.
// Pure movement: no drawing here, the renderer paints what this returns.
import { FIELD, GROUND_Y, TURKEY_HOME_X, TURKEY_MAX_X, TURKEY_MIN_X } from './config.js';

export const TURKEY_WIDTH = 74;
export const TURKEY_HEIGHT = 78;
export const TURKEY_SLIDE_HEIGHT = 38;
const JUMP_SPEED = 1100;
const GRAVITY = 2500;
const MOVE_SPEED = 300;
const DRIFT_HOME = 140;

export function createTurkey() {
  return {
    x: TURKEY_HOME_X,
    y: GROUND_Y - TURKEY_HEIGHT,
    vy: 0,
    width: TURKEY_WIDTH,
    height: TURKEY_HEIGHT,
    sliding: 0,
    dashTime: 0,
    dashCharges: 2,
    shield: false,
    invulnerable: 0,
    hiding: 0,
    grounded: true,
    vx: 0,
    runCycle: 0,
  };
}

/** The turkey's feet: where he stands on the ground. */
export function turkeyFeet(turkey) {
  return turkey.y + turkey.height;
}

/** Is the turkey low enough to pass under a hanging branch? */
export function turkeyIsLow(turkey) {
  return turkey.sliding > 0 || turkey.hiding > 0;
}

/** Jump: only from the ground, never while sliding or hiding. */
export function jumpTurkey(turkey) {
  if (!turkey.grounded || turkey.sliding > 0 || turkey.hiding > 0) return false;
  turkey.vy = -JUMP_SPEED;
  turkey.grounded = false;
  return true;
}

/** Slide: duck low for a short burst, to pass under branches and knives. */
export function slideTurkey(turkey) {
  if (!turkey.grounded || turkey.hiding > 0) return false;
  turkey.sliding = 0.7;
  turkey.height = TURKEY_SLIDE_HEIGHT;
  turkey.y = GROUND_Y - TURKEY_SLIDE_HEIGHT;
  return true;
}

/** Dash: a burst of speed that also buys distance from the farmer. */
export function dashTurkey(turkey) {
  if (turkey.dashCharges <= 0 || turkey.dashTime > 0 || turkey.hiding > 0) return false;
  turkey.dashCharges -= 1;
  turkey.dashTime = 0.35;
  return true;
}

/** Hide: duck into a haystack; the farmer loses the trail while you sit tight. */
export function hideTurkey(turkey) {
  if (!turkey.grounded || turkey.hiding > 0) return false;
  turkey.hiding = 1.5;
  return true;
}

/** One fixed step of turkey physics. `move` is -1, 0 or 1 (left, still, right). */
export function stepTurkey(turkey, move, dt) {
  if (turkey.hiding > 0) {
    turkey.hiding -= dt;
    return;
  }
  if (turkey.dashTime > 0) turkey.dashTime -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  if (turkey.sliding > 0) {
    turkey.sliding -= dt;
    if (turkey.sliding <= 0) {
      turkey.height = TURKEY_HEIGHT;
      turkey.y = GROUND_Y - TURKEY_HEIGHT;
    }
  }
  // Sideways: the player steers; while airborne the turkey holds his line (no drift),
  // so a jump timed by time-to-impact lands where the pilot expects. On the ground
  // he drifts back to his running lane when the player lets go.
  let vx = 0;
  if (move !== 0) {
    turkey.x += move * MOVE_SPEED * dt;
    vx = move * MOVE_SPEED;
  } else if (turkey.grounded) {
    const home = TURKEY_HOME_X;
    const drift = Math.sign(home - turkey.x) * Math.min(Math.abs(home - turkey.x), DRIFT_HOME * dt);
    turkey.x += drift;
    vx = drift / dt;
  }
  turkey.vx = vx;
  turkey.x = Math.max(TURKEY_MIN_X, Math.min(TURKEY_MAX_X, turkey.x));
  // Vertical: gravity, then land.
  if (!turkey.grounded) {
    turkey.vy += GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y - turkey.height) {
      turkey.y = GROUND_Y - turkey.height;
      turkey.vy = 0;
      turkey.grounded = true;
    }
  }
  turkey.runCycle += dt * (turkey.grounded ? 11 : 4);
}

/** The turkey's box, for collisions. */
export function turkeyBox(turkey) {
  return { x: turkey.x, y: turkey.y, width: turkey.width, height: turkey.height };
}

/** Reset the turkey to the start line. */
export function resetTurkey(turkey) {
  const fresh = createTurkey();
  Object.assign(turkey, fresh);
}

export { FIELD };
