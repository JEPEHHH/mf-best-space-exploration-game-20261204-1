// Screenshot staging for ?shot=start|play|end. Each scene runs the real rules forward from a fresh world with a tiny autopilot so the frame looks like a real game.
import { STAGE, SHIP, SCAN, TARGET, FUEL } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_NO_FUEL, EVENT_OUT_OF_MAP, EVENT_LANDED } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY } from './render.js';

const HORIZON = 0.6;
const SAMPLE = 1 / 30;
const DIRECTIONS = [-1, 0, 1];
const SAFETY = 6;

function autopilot(state) {
  const ship = state.ship;
  const sector = state.sector;
  const nearest = worldNearest(sector, ship);
  if (!nearest) return 0;

  const target = nearest.target;
  const angle = Math.atan2(target.y - ship.y, target.x - ship.x);
  let wanted = 0;
  if (angle > 0.15) wanted = 1;
  else if (angle < -0.15) wanted = -1;

  // Keep clear of asteroids that are coming at us.
  let avoid = 0;
  for (const a of state.asteroids) {
    const dx = ship.x - a.x;
    const dy = ship.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < SHIP.radius + a.r + SAFETY) {
      const push = Math.atan2(dy, dx);
      if (push > 0) avoid = 1;
      else avoid = -1;
    }
  }
  if (avoid !== 0 && avoid !== wanted) return avoid;
  return wanted;
}

function worldNearest(sector, ship) {
  let best = null;
  let bestDist = Infinity;
  for (const cell of sector.cells) {
    if (cell.kind === 'star' || cell.scanned) continue;
    const dx = cell.x - ship.x;
    const dy = cell.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < bestDist) {
      bestDist = dist;
      best = cell;
    }
  }
  return best ? { target: best, dist: bestDist } : null;
}

export function stageShot(name, worldSeed) {
  const random = createRandom(worldSeed);
  const world = createWorld(worldSeed);

  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < STAGE.height * 0.18; i += 1 / 60) {
      world.step(1 / 60, { thrust: false, brake: false, left: 0, right: 0 });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  // Play a short scene with simple autopilot; it may land, run out of fuel, or fly off map.
  let alive = true;
  let lastLanded = null;
  for (let i = 0; i < 3600 && alive; i += 1 / 60) {
    const events = world.step(1 / 60, {
      thrust: true,
      brake: false,
      left: autopilot(world.state),
      right: 0,
    });
    if (events & EVENT_NO_FUEL) alive = false;
    if (events & EVENT_OUT_OF_MAP) alive = false;
    if (events & EVENT_LANDED) {
      lastLanded = world.state.ship.landingTarget;
      alive = false;
    }
    if (world.state.ship.fuel <= 0 && world.state.ship.landed) alive = false;
    if (!world.state.running) alive = false;
  }

  if (lastLanded) {
    return { screen: SCREEN_PLAY, best: world.state.score, landed: lastLanded };
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
