// Rufus Runs — the four legs of the escape: what each stage looks like and throws at you.
import { STAGES, stageFor } from './config.js';

/** The stage the turkey is running through right now. */
export function currentStage(distance) {
  return stageFor(distance);
}

/** Which leg (1-4) the distance sits in. */
export function legOf(distance) {
  return stageFor(distance).leg;
}

/** True once the turkey has crossed into a later leg than `before`. */
export function crossedLeg(beforeDistance, afterDistance) {
  return legOf(afterDistance) > legOf(beforeDistance);
}

/** Pick a spawn kind for this stage, weighted by the stage table. */
export function pickSpawn(random, stage) {
  const table = stage.spawn;
  const kinds = Object.keys(table);
  let total = 0;
  for (const kind of kinds) total += table[kind];
  let roll = random.next() * total;
  for (const kind of kinds) {
    roll -= table[kind];
    if (roll <= 0) return kind;
  }
  return 'corn';
}

/** The palette the renderer paints for this stage. */
export function stagePalette(stage) {
  return { sky: stage.sky, grass: stage.grass, dirt: stage.dirt, accent: stage.accent };
}

/** All four stage banners, for the title screen's stage list. */
export function stageList() {
  return STAGES.map((s) => `${s.leg}. ${s.name}`);
}
