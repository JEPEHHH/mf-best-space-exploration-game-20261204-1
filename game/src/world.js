// The map, the ship, the targets you can land on, the asteroid fields you fly through, and the fuel economy of each trip.
import { SECTOR, SHIP, TARGET, FUEL, PARTICLE } from './config.js';
import { createRandom } from './random.js';
import { describeSector, pickRandom } from './narrative.js';

export const EVENT_LANDED = 1;
export const EVENT_SCANNED = 2;
export const EVENT_SCANNED_GOOD = 4;
export const EVENT_TOO_FAR = 8;
export const EVENT_NO_FUEL = 16;
export const EVENT_OUT_OF_MAP = 32;

const ASTEROID_CADENCE = 1.6;
const ASTEROID_SPEED_MIN = 90;
const ASTEROID_SPEED_MAX = 220;
const ASTEROID_RADIUS = 8;

export function createWorld(randomSeed) {
  const random = createRandom(randomSeed);
  const ship = {
    x: STAGE.width * 0.5,
    y: STAGE.height * 0.5,
    angle: 0,
    vx: 0,
    vy: 0,
    fuel: FUEL.start,
    scansSinceRefuel: 0,
    landed: false,
    landingTarget: null,
    landedAt: 0,
  };

  const sector = buildSector(random);
  const asteroids = [];
  let asteroidTimer = random() * ASTEROID_CADENCE;
  const particles = [];
  const log = [];
  const state = {
    ship,
    sector,
    asteroids,
    asteroidTimer,
    particles,
    log,
    time: 0,
    score: 0,
    mapped: 0,
    totalScanned: 0,
    scannedGood: 0,
    running: true,
  };

  function reset() {
    ship.x = STAGE.width * 0.5;
    ship.y = STAGE.height * 0.5;
    ship.angle = -Math.PI / 4;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = FUEL.start;
    ship.scansSinceRefuel = 0;
    ship.landed = false;
    ship.landingTarget = null;
    ship.landedAt = 0;
    asteroids.length = 0;
    asteroidTimer = random() * ASTEROID_CADENCE;
    particles.length = 0;
    log.length = 0;
    state.time = 0;
    state.score = 0;
    state.mapped = 0;
    state.totalScanned = 0;
    state.scannedGood = 0;
    state.running = true;
  }

  function buildSector(random) {
    const cells = [];
    for (let row = 0; row < SECTOR.row; row += 1) {
      for (let col = 0; col < SECTOR.col; col += 1) {
        const cx = SECTOR.margin + col * (STAGE.width - 2 * SECTOR.margin) / (SECTOR.col - 1);
        const cy = SECTOR.margin + row * (STAGE.height - 2 * SECTOR.margin) / (SECTOR.row - 1);
        const name = planetName(random);
        const mask = name & 3;
        const kind = mask === 0 ? 'star' : mask === 1 ? 'planet' : mask === 2 ? 'asteroidField' : 'site';
        cells.push({
          x: cx,
          y: cy,
          name,
          kind,
          scanned: false,
          credits: 100,
          description: '',
        });
      }
    }
    return { cells, random };
  }

  function planetName(random) {
    const start = ['Aether', 'Vega', 'Meridia', 'Gale', 'Octa', 'Lyra', 'Nova', 'Ember', 'Slate', 'Corona', 'Zephyr', 'Pallas', 'Drift', 'Terra', 'Orion', 'Helios', 'Kael', 'Vela'];
    const mid = ['', 'ris', 'mon', 'ia', 'ra', 'on', 'tor', 'par', 'an', 'or', 'mis', 'th', 'lix'];
    const end = [' Prime', ' Minor', ' Major', ' Station', ' Belt', ' Gate', '', ' Outpost', ' Ruins'];
    return pickRandom(start, random) + pickRandom(mid, random) + pickRandom(end, random);
  }

  function enrichSector(sector, random) {
    for (const cell of sector.cells) {
      if (cell.kind === 'star') {
        cell.description = 'A bright star; fuel here refills your tanks but gives no discoveries.';
        cell.credits = 60 + Math.floor(random() * 90);
      } else if (cell.kind === 'planet') {
        const size = random();
        if (size < 0.33) {
          cell.description = 'A cold rocky planet with thin atmospheres and stubborn minerals.';
          cell.credits = 100 + Math.floor(random() * 140);
        } else if (size < 0.66) {
          cell.description = 'A temperate world with water, dust storms, and signs of past activity.';
          cell.credits = 200 + Math.floor(random() * 160);
        } else {
          cell.description = 'A rich planet with diverse resources and layered geology.';
          cell.credits = 320 + Math.floor(random() * 180);
        }
      } else if (cell.kind === 'asteroidField') {
        cell.description = 'A belt of drifting stone; modest minerals and a lot of caution.';
        cell.credits = 80 + Math.floor(random() * 120);
      } else {
        cell.description = 'An old site with ruins or wreckage; a small story and a modest find.';
        cell.credits = 160 + Math.floor(random() * 140);
      }
    }
  }

  enrichSector(sector, random);

  function nearestTarget(ship) {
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
    return { target: best, dist: bestDist };
  }

  function spawnAsteroid() {
    const edge = Math.floor(Math.random() * 4);
    let x, y;
    if (edge === 0) {
      x = Math.random() * STAGE.width;
      y = -ASTEROID_RADIUS;
    } else if (edge === 1) {
      x = STAGE.width + ASTEROID_RADIUS;
      y = Math.random() * STAGE.height;
    } else if (edge === 2) {
      x = Math.random() * STAGE.width;
      y = STAGE.height + ASTEROID_RADIUS;
    } else {
      x = -ASTEROID_RADIUS;
      y = Math.random() * STAGE.height;
    }
    const r = ASTEROID_RADIUS * (0.8 + Math.random() * 0.5);
    const angle = Math.atan2(ship.y - y, ship.x - x) + (Math.random() - 0.5) * 0.6;
    const speed = ASTEROID_SPEED_MIN + Math.random() * (ASTEROID_SPEED_MAX - ASTEROID_SPEED_MIN);
    asteroids.push({
      x,
      y,
      r,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    });
  }

  function emitThrustParticles() {
    const a = ship.angle + Math.PI;
    const base = SHIP.radius * 0.6;
    const count = PARTICLE.emitPerThrust * (0.8 + Math.random() * 0.4);
    for (let i = 0; i < count; i += 1) {
      const spread = (Math.random() - 0.5) * 0.6;
      const age = PARTICLE.maxAge * (0.3 + Math.random() * 0.7);
      const size = 2 + Math.random() * 4;
      const hue = 30 + Math.random() * 20;
      particles.push({
        x: ship.x + Math.cos(a) * base,
        y: ship.y + Math.sin(a) * base,
        vx: Math.cos(a + spread) * (-80 - Math.random() * 120) + ship.vx * 0.2,
        vy: Math.sin(a + spread) * (-80 - Math.random() * 120) + ship.vy * 0.2,
        age,
        maxAge: age,
        size,
        hue,
      });
    }
  }

  function emitScanPulse() {
    for (let i = 0; i < 20; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * SCAN.radius;
      particles.push({
        x: ship.x,
        y: ship.y,
        vx: Math.cos(a) * r * 0.8,
        vy: Math.sin(a) * r * 0.8,
        age: 0.5,
        maxAge: 0.5,
        size: 3 + Math.random() * 3,
        hue: 200,
      });
    }
  }

  function step(dt, input) {
    const { thrust, brake, left, right } = input;
    let events = 0;
    state.time += dt;

    // Ship rotation and thrust — all the flying is here.
    if (left) ship.angle -= SHIP.turnSpeed * dt;
    if (right) ship.angle += SHIP.turnSpeed * dt;
    if (thrust && ship.fuel > 0) {
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerThrust * dt);
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
      emitThrustParticles();
      if (Math.random() < 0.2) emitThrustParticles();
    } else if (!thrust && brake && ship.fuel > 0) {
      // Brake is a short burn opposite to velocity.
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 10) {
        ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerThrust * 0.6 * dt);
        const bx = -ship.vx / speed;
        const by = -ship.vy / speed;
        ship.vx += bx * SHIP.thrust * 0.8 * dt;
        ship.vy += by * SHIP.thrust * 0.8 * dt;
      }
    }
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);

    // Drag and integrate position.
    ship.vx *= SHIP.drag;
    ship.vy *= SHIP.drag;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // Out-of-map? Mark it but keep flying; the pathing hint will push you back.
    if (ship.x < -STAGE.width * 0.3 || ship.x > STAGE.width * 1.3 || ship.y < -STAGE.height * 0.3 || ship.y > STAGE.height * 1.3) {
      events |= EVENT_OUT_OF_MAP;
      ship.x = Math.max(40, Math.min(STAGE.width - 40, ship.x));
      ship.y = Math.max(40, Math.min(STAGE.height - 40, ship.y));
      ship.vx *= 0.7;
      ship.vy *= 0.7;
    }

    // Asteroid spawning cadence.
    asteroidTimer -= dt;
    if (asteroidTimer <= 0) {
      spawnAsteroid();
      asteroidTimer = ASTEROID_CADENCE * (0.6 + Math.random() * 0.8);
    }

    // Asteroid movement and collision.
    for (const a of asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
    }
    if (!ship.landed) {
      for (const a of asteroids) {
        const dx = ship.x - a.x;
        const dy = ship.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < SHIP.radius + a.r) {
          // A hit costs fuel, not lives, and scatters the ship a little.
          ship.fuel = Math.max(0, ship.fuel - 30);
          const push = 120;
          ship.vx += (dx / dist) * push;
          ship.vy += (dy / dist) * push;
        }
      }
      // Remove asteroids that are well outside the playfield.
      for (let i = asteroids.length - 1; i >= 0; i -= 1) {
        const a = asteroids[i];
        if (a.x < -400 || a.x > STAGE.width + 400 || a.y < -400 || a.y > STAGE.height + 400) asteroids.splice(i, 1);
      }
    }

    // Particles.
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.age -= dt;
      if (p.age <= 0) particles.splice(i, 1);
    }

    // Landed state.
    if (ship.landed) {
      ship.landedAt += dt;
      if (ship.landingTarget) {
        if (ship.landedAt >= 1.2) {
          // Score the landing and return home.
          state.score += ship.landingTarget.credits;
          ship.scansSinceRefuel = 0;
          ship.fuel = Math.min(FUEL.start, ship.fuel + FUEL.refuel);
          if (ship.landingTarget.scanned) {
            state.scannedGood += 1;
          }
          log.push({ target: ship.landingTarget, time: state.time });
          ship.landingTarget = null;
          ship.landed = false;
          ship.landedAt = 0;
          events |= EVENT_LANDED;
        }
      }
    }

    return events;
  }

  function scan() {
    if (ship.landed) return EVENT_TOO_FAR;
    if (ship.fuel < SCAN.radius * 0.15) return EVENT_NO_FUEL;
    emitScanPulse();
    ship.fuel = Math.max(0, ship.fuel - SCAN.radius * 0.15);
    ship.scansSinceRefuel += 1;
    let anyGood = false;
    for (const cell of sector.cells) {
      if (cell.kind === 'star') continue;
      const dx = cell.x - ship.x;
      const dy = cell.y - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= SCAN.radius) {
        cell.scanned = true;
        state.totalScanned += 1;
        state.mapped += 1;
        if (!cell.scanned) {
          // already scanned? this loop marks it and then checks.
        }
        if (cell.credits >= TARGET.minCredits) {
          anyGood = true;
        }
      }
    }
    // Recompute scannedGood from already-scanned good cells after this scan.
    state.scannedGood = sector.cells.filter((c) => c.scanned && c.credits >= TARGET.minCredits).length;
    if (!anyGood) return EVENT_SCANNED;
    return EVENT_SCANNED | EVENT_SCANNED_GOOD;
  }

  function startLanding(target) {
    if (ship.landed || target.kind === 'star') return false;
    ship.landed = true;
    ship.landingTarget = target;
    ship.landedAt = 0;
    return true;
  }

  reset();
  return {
    state,
    reset,
    step,
    scan,
    startLanding,
    nearestTarget,
    log,
    sector,
    asteroids,
    particles,
  };
}
