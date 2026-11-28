// Rufus Runs — the world: one run from the farmyard to the forest gate.
// Spawns obstacles and pickups, moves everything, scores, and decides caught or escaped.
import { BELL_SECONDS, FIELD, GROUND_Y, LIVES, POINTS, RUN_LENGTH_M, STAGES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createTurkey, dashTurkey, hideTurkey, jumpTurkey, resetTurkey, slideTurkey, stepTurkey, turkeyBox, turkeyIsLow } from './turkey.js';
import { chaseFarmer, createFarmer, farmerCaught, farmerCloses, farmerLoses, resetFarmer } from './farmer.js';
import { createOven, ovenBodyBox, ovenFlameBox, ovenIsBlasting, stepOven } from './oven.js';
import { createKnife, knifeBox, stepKnife } from './knife.js';
import { crossedLeg, currentStage, pickSpawn } from './stages.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_STAGE = 8;
export const EVENT_PICKUP = 16;

const PX_PER_METRE = 42;
const SPAWN_AHEAD_M = 34;
const PATTERN_GAP_M = 16;

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  return {
    random: random || createRandom((Math.random() * 4294967296) >>> 0),
    turkey: createTurkey(),
    farmer: createFarmer(),
    distance: 0,
    score: 0,
    lives: LIVES,
    bell: BELL_SECONDS,
    bellRang: false,
    speed: STAGES[0].speed,
    stage: STAGES[0],
    obstacles: [],
    pickups: [],
    knives: [],
    ovens: [],
    haystacks: [],
    spawnAt: 18,
    lastSpawnKind: '',
    lastSpawnAt: 0,
    time: 0,
    escaped: false,
    over: false,
    banner: '',
    bannerTime: 0,
    combo: 0,
    message: '',
    messageTime: 0,
  };
}

export function resetWorld(world) {
  const random = world.random;
  const fresh = createWorld(random);
  Object.keys(fresh).forEach((key) => { world[key] = fresh[key]; });
  resetTurkey(world.turkey);
  resetFarmer(world.farmer);
  world.banner = STAGES[0].banner;
  world.bannerTime = 2.4;
}

/** The turkey's speed right now, in metres per second (dash doubles it briefly). */
export function runSpeed(world) {
  const base = world.stage.speed;
  return world.turkey.dashTime > 0 ? base * 2.1 : base;
}

/** Spawn the next pattern of obstacles and pickups ahead of the turkey. */
function spawnPattern(world) {
  const stage = world.stage;
  const atM = world.spawnAt;
  const screenX = FIELD.width + (atM - world.distance) * PX_PER_METRE;
  let kind = pickSpawn(world.random, stage);
  const r = world.random;
  // A jump (fence, crate, oven) and a branch (slide) must never sit close together:
  // the turkey cannot jump a fence and slide under a branch in the same breath.
  const jumpKinds = ['fence', 'crate', 'oven'];
  const gapSinceLast = atM - (world.lastSpawnAt || 0);
  if (kind === 'branch' && jumpKinds.includes(world.lastSpawnKind) && gapSinceLast < 25) kind = 'corn';
  if (jumpKinds.includes(kind) && world.lastSpawnKind === 'branch' && gapSinceLast < 25) kind = 'corn';
  world.lastSpawnKind = kind;
  world.lastSpawnAt = atM;
  if (kind === 'fence') {
    world.obstacles.push({ kind: 'fence', x: screenX, y: GROUND_Y - 64, width: 46, height: 64, active: true });
  } else if (kind === 'crate') {
    world.obstacles.push({ kind: 'crate', x: screenX, y: GROUND_Y - 52, width: 58, height: 52, active: true });
  } else if (kind === 'branch') {
    world.obstacles.push({ kind: 'branch', x: screenX, y: GROUND_Y - 96, width: 70, height: 26, low: true, active: true });
  } else if (kind === 'mud') {
    world.obstacles.push({ kind: 'mud', x: screenX, y: GROUND_Y - 10, width: 130, height: 12, active: true });
  } else if (kind === 'corn') {
    const n = r.int(1, 3);
    for (let i = 0; i < n; i += 1) {
      world.pickups.push({ kind: 'corn', x: screenX + i * 52, y: GROUND_Y - 60 - r.int(0, 90), width: 34, height: 44, active: true });
    }
  } else if (kind === 'golden') {
    world.pickups.push({ kind: 'golden', x: screenX, y: GROUND_Y - 170, width: 38, height: 48, active: true });
  } else if (kind === 'wishbone') {
    world.pickups.push({ kind: 'wishbone', x: screenX, y: GROUND_Y - 70, width: 36, height: 40, active: true });
  } else if (kind === 'feather') {
    world.pickups.push({ kind: 'feather', x: screenX, y: GROUND_Y - 120, width: 30, height: 40, active: true });
  } else if (kind === 'haystack') {
    world.haystacks.push({ kind: 'haystack', x: screenX, y: GROUND_Y - 74, width: 96, height: 74, active: true });
  } else if (kind === 'knife') {
    // Aim the knife where the turkey will be when it lands: the fall takes ~1.1 s,
    // and the world scrolls ~420 px in that time, so spawn it that far ahead of him.
    world.knives.push(createKnife(world.turkey.x + 420 + r.range(-30, 60), r));
  } else if (kind === 'oven') {
    world.ovens.push(createOven(screenX, r));
  }
  world.spawnAt = atM + PATTERN_GAP_M + r.range(0, 7);
}

/** A hit: the shield eats it, or a life goes and the farmer closes in. */
function takeHit(world) {
  if (world.turkey.invulnerable > 0) return EVENT_NONE;
  if (world.turkey.shield) {
    world.turkey.shield = false;
    world.turkey.invulnerable = 1.2;
    world.message = 'Wishbone blocked it!';
    world.messageTime = 1.6;
    return EVENT_HIT;
  }
  world.lives -= 1;
  world.combo = 0;
  world.turkey.invulnerable = 1.6;
  farmerCloses(world.farmer, 4);
  world.message = world.lives > 0 ? 'Ouch! Otis is closer!' : 'Caught!';
  world.messageTime = 1.6;
  if (world.lives <= 0) {
    world.over = true;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

/** One fixed step. `move` -1/0/1, `actions` {jump, slide, dash, hide}. */
export function stepWorld(world, move, actions, dt) {
  if (world.over || world.escaped) return EVENT_NONE;
  let events = EVENT_NONE;
  const beforeDistance = world.distance;
  const hiding = world.turkey.hiding > 0;

  if (actions.jump) jumpTurkey(world.turkey);
  if (actions.slide) slideTurkey(world.turkey);
  if (actions.dash && dashTurkey(world.turkey)) farmerLoses(world.farmer, 5);
  if (actions.hide) {
    const near = world.haystacks.find((h) => h.active && Math.abs(h.x - world.turkey.x) < 110);
    if (near && hideTurkey(world.turkey)) {
      near.active = false;
      farmerLoses(world.farmer, 8);
      world.message = 'Hidden! Otis runs straight past…';
      world.messageTime = 1.6;
    }
  }

  stepTurkey(world.turkey, move, dt);

  // Distance and score: the run only advances while the turkey is not hiding.
  if (!hiding) {
    const speed = runSpeed(world);
    world.distance += (speed * dt);
    world.score += Math.floor(speed * dt * POINTS.metre);
    world.time += dt;
    world.bell -= dt;
    if (world.bell <= 0 && !world.bellRang) {
      world.bell = 0;
      world.bellRang = true;
      world.message = 'DINNER BELL! Otis sprints!';
      world.messageTime = 2.2;
    }
  }

  // Stage changes.
  const stage = currentStage(world.distance);
  if (stage !== world.stage) {
    world.stage = stage;
    world.speed = stage.speed;
    world.score += POINTS.stageClear;
    world.banner = stage.banner;
    world.bannerTime = 2.4;
    world.turkey.dashCharges = Math.min(3, world.turkey.dashCharges + 1);
    events |= EVENT_STAGE;
  }
  if (crossedLeg(beforeDistance, world.distance) && world.stage === stage && world.bannerTime <= 0) {
    world.banner = stage.banner;
    world.bannerTime = 2.4;
  }

  // Spawning.
  if (world.distance + SPAWN_AHEAD_M >= world.spawnAt) spawnPattern(world);

  // Move everything left at the run speed; ovens and knives step on their own clocks.
  const scrollPx = runSpeed(world) * PX_PER_METRE * dt * (hiding ? 0 : 1);
  for (const list of [world.obstacles, world.pickups, world.haystacks, world.ovens]) {
    for (const item of list) item.x -= scrollPx;
  }
  for (const knife of world.knives) { knife.x -= scrollPx; stepKnife(knife, dt); }
  for (const oven of world.ovens) stepOven(oven, dt);

  // Prune what scrolled off.
  const keep = (item) => item.active && item.x + (item.width || 40) > -80;
  world.obstacles = world.obstacles.filter(keep);
  world.pickups = world.pickups.filter(keep);
  world.knives = world.knives.filter(keep);
  world.ovens = world.ovens.filter(keep);
  world.haystacks = world.haystacks.filter(keep);

  // The farmer: chase, search, sprint in the final stretch.
  const finalStretch = world.distance >= RUN_LENGTH_M - 150;
  chaseFarmer(world.farmer, dt, finalStretch, world.bellRang);
  if (farmerCaught(world.farmer)) {
    world.over = true;
    return events | EVENT_OVER;
  }

  // Collisions.
  const box = turkeyBox(world.turkey);
  const inMud = world.obstacles.some((o) => o.kind === 'mud' && o.active && boxesOverlap(box, o));
  if (inMud) farmerCloses(world.farmer, 0.35 * dt);
  for (const o of world.obstacles) {
    if (!o.active || o.kind === 'mud') continue;
    if (o.low) {
      // A hanging branch: only a standing turkey is hit; slide under it.
      if (!turkeyIsLow(world.turkey) && boxesOverlap(box, o)) {
        o.active = false;
        events |= takeHit(world);
      }
    } else if (boxesOverlap(box, o)) {
      o.active = false;
      events |= takeHit(world);
    }
    if (world.over) return events | EVENT_OVER;
  }
  for (const oven of world.ovens) {
    if (!oven.active) continue;
    if (ovenIsBlasting(oven) && boxesOverlap(box, ovenFlameBox(oven))) {
      events |= takeHit(world);
    } else if (boxesOverlap(box, ovenBodyBox(oven))) {
      events |= takeHit(world);
    }
    if (world.over) return events | EVENT_OVER;
  }
  for (const knife of world.knives) {
    if (!knife.active) continue;
    if (boxesOverlap(box, knifeBox(knife))) {
      knife.active = false;
      events |= takeHit(world);
      if (world.over) return events | EVENT_OVER;
    }
  }

  // Pickups.
  for (const p of world.pickups) {
    if (!p.active) continue;
    if (boxesOverlap(box, p)) {
      p.active = false;
      world.combo += 1;
      if (p.kind === 'corn') { world.score += POINTS.corn; world.message = `Corn! +${POINTS.corn}`; }
      else if (p.kind === 'golden') { world.score += POINTS.goldenCorn; world.message = `Golden corn! +${POINTS.goldenCorn}`; }
      else if (p.kind === 'wishbone') { world.turkey.shield = true; world.message = 'Wishbone! One hit blocked.'; }
      else if (p.kind === 'feather') { world.turkey.dashCharges = Math.min(3, world.turkey.dashCharges + 1); world.message = 'Feather dash!'; }
      world.messageTime = 1.1;
      events |= EVENT_PICKUP;
    }
  }

  if (world.bannerTime > 0) world.bannerTime -= dt;
  if (world.messageTime > 0) world.messageTime -= dt;

  // Escape: the forest gate.
  if (world.distance >= RUN_LENGTH_M) {
    world.escaped = true;
    world.score += POINTS.escapeBonus;
    return events | EVENT_ESCAPED;
  }
  return events;
}

/** Fresh world for a new run, seeded. */
export function startRun(seed) {
  const world = createWorld(createRandom(seed >>> 0));
  resetWorld(world);
  return world;
}

export { STEP };
