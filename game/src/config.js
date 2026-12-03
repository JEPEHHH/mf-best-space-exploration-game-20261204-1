// Constants touched by a future tuning pass: playfield, ship, fuel budget, scan window, planet cadence.
export const STAGE = { width: 960, height: 600 };
export const SHIP = {
  radius: 12,
  turnSpeed: 3.2,
  thrust: 240,
  drag: 0.98,
  fuelPerThrust: 1.4,
  fuelBurn: 0.02,
};
export const FUEL = { start: 1000, refuel: 150 };
export const SCAN = { radius: 88, cooldown: 1.2 };
export const SECTOR = { row: 5, col: 6, margin: 70 };
export const TARGET = {
  minHole: 18,
  maxHole: 44,
  tryEvery: 48,
  minCredits: 200,
  readableDistance: 110,
};
export const PARTICLE = { maxAge: 1.6, emitPerThrust: 6 };
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'hull-drift.map-v1';
