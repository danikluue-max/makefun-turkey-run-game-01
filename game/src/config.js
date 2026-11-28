// Rufus Runs — a Thanksgiving escape. Tuning and stage table.
// One file, one job: every number the game balances on lives here.
export const STEP = 1 / 60;
export const FIELD = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const TURKEY_HOME_X = 330;
export const TURKEY_MIN_X = 120;
export const TURKEY_MAX_X = 580;
export const RUN_LENGTH_M = 1200;
export const BELL_SECONDS = 150;
export const LIVES = 3;
export const BEST_KEY = 'rufus-runs-best';

// The four legs of the escape. Distance in metres, speed in metres per second.
export const STAGES = [
  {
    name: 'FARMYARD', leg: 1, from: 0, to: 300, speed: 8.5,
    sky: ['#ffd98a', '#ffb347'], grass: '#7ec850', dirt: '#c98f4e',
    accent: '#d94f3d', banner: 'LEG 1 — THE FARMYARD',
    spawn: { fence: 5, crate: 4, branch: 2, mud: 2, corn: 6, golden: 1, wishbone: 1, feather: 1, haystack: 2, knife: 0, oven: 0 },
  },
  {
    name: 'CORNFIELD', leg: 2, from: 300, to: 600, speed: 9.5,
    sky: ['#ffe9a3', '#f7b733'], grass: '#e8b93c', dirt: '#a8763e',
    accent: '#e07b39', banner: 'LEG 2 — THE CORNFIELD',
    spawn: { fence: 5, crate: 3, branch: 4, mud: 3, corn: 6, golden: 2, wishbone: 1, feather: 1, haystack: 2, knife: 2, oven: 0 },
  },
  {
    name: 'KITCHEN', leg: 3, from: 600, to: 900, speed: 10.5,
    sky: ['#ff9d5c', '#c94b4b'], grass: '#8a5a3b', dirt: '#6e4527',
    accent: '#ff5a3c', banner: 'LEG 3 — THE KITCHEN',
    spawn: { fence: 3, crate: 4, branch: 3, mud: 2, corn: 5, golden: 2, wishbone: 1, feather: 2, haystack: 1, knife: 4, oven: 5 },
  },
  {
    name: 'FOREST GATE', leg: 4, from: 900, to: 1200, speed: 11.5,
    sky: ['#7b5ea7', '#2e4a7a'], grass: '#3f7a4e', dirt: '#5d4632',
    accent: '#ffd94d', banner: 'FINAL LEG — THE FOREST GATE',
    spawn: { fence: 5, crate: 3, branch: 4, mud: 2, corn: 5, golden: 2, wishbone: 1, feather: 2, haystack: 2, knife: 4, oven: 0 },
  },
];

export function stageFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].from) return STAGES[i];
  }
  return STAGES[0];
}

// Points.
export const POINTS = {
  corn: 25,
  goldenCorn: 100,
  stageClear: 500,
  metre: 1,
  escapeBonus: 1000,
};
