// Rufus Runs — Farmer Otis: he chases, he searches, and in the final stretch he sprints.
// His gap (metres behind the turkey) is the run's second clock: at zero, you are caught.
export const FARMER_START_GAP = 25;
export const FARMER_CATCH_GAP = 0;
const SEARCH_GAP = 32;
const CHASE_DRIFT = 0.25;

export function createFarmer() {
  return {
    gap: FARMER_START_GAP,
    state: 'chase', // chase | search | sprint
    runCycle: 0,
    taunt: 0,
    tauntText: '',
  };
}

const TAUNTS = [
  'Get back on the platter, Rufus!',
  'That bird is my Thanksgiving!',
  'Come here, you feathered rascal!',
  'No turkey escapes Otis!',
];

/** The farmer closes in after a stumble. */
export function farmerCloses(farmer, metres) {
  farmer.gap = Math.max(FARMER_CATCH_GAP, farmer.gap - metres);
}

/** The farmer loses ground when the turkey dashes or hides. */
export function farmerLoses(farmer, metres) {
  farmer.gap += metres;
}

/** Chase: the gap drifts, the farmer taunts, and far behind he starts searching. */
export function chaseFarmer(farmer, dt, finalStretch, bellRang) {
  farmer.runCycle += dt * 9;
  if (farmer.taunt > 0) farmer.taunt -= dt;
  else if (Math.random() < dt * 0.08) {
    farmer.taunt = 2.2;
    farmer.tauntText = TAUNTS[Math.floor(Math.random() * TAUNTS.length)];
  }
  if (bellRang || finalStretch) {
    farmer.state = 'sprint';
    farmer.gap -= 1.4 * dt;
  } else if (farmer.gap >= SEARCH_GAP) {
    farmer.state = 'search';
    farmer.gap -= CHASE_DRIFT * dt;
  } else {
    farmer.state = 'chase';
    farmer.gap -= CHASE_DRIFT * 0.4 * dt;
  }
  if (farmer.gap < FARMER_CATCH_GAP) farmer.gap = FARMER_CATCH_GAP;
}

/** Has the farmer caught the turkey? */
export function farmerCaught(farmer) {
  return farmer.gap <= FARMER_CATCH_GAP;
}

/** Sprint: the final stretch. The farmer runs his fastest and the gap melts. */
export function sprintFarmer(farmer, dt) {
  farmer.state = 'sprint';
  farmer.gap -= 1.6 * dt;
  if (farmer.gap < FARMER_CATCH_GAP) farmer.gap = FARMER_CATCH_GAP;
}

/** Search: far behind, the farmer looks around instead of running. */
export function searchFarmer(farmer, dt) {
  farmer.state = 'search';
  farmer.gap -= CHASE_DRIFT * dt;
}

/** The farmer's screen position, from his gap behind the turkey. */
export function farmerScreenX(turkeyX, gap) {
  return turkeyX - 60 - gap * 9;
}

/** Reset the farmer to the start line. */
export function resetFarmer(farmer) {
  const fresh = createFarmer();
  Object.assign(farmer, fresh);
}
