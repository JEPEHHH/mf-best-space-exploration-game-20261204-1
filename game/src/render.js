// The renderer: starfield, ship, targets, asteroids, scan ring, particles, HUD and log.
import { STAGE, SHIP, SCAN, TARGET, FONT, BEST_KEY } from './config.js';
import { KIND_COIN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

const TARGET_HIT_DIST = 22;

function rgbToRgb(r, g, b) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function colorFor(target) {
  if (target.kind === 'star') return '#f4c26a';
  if (target.kind === 'planet') return '#7fc2e8';
  if (target.kind === 'asteroidField') return '#9aa6b5';
  return '#c6a17a';
}

function kindLabel(target) {
  if (target.kind === 'star') return 'Star';
  if (target.kind === 'planet') return 'Planet';
  if (target.kind === 'asteroidField') return 'Belt';
  return 'Site';
}

function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = new Map();
  const mappedLabel = new Map();
  const fuelLabel = new Map();
  const placeLabel = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / STAGE.width, height / STAGE.height);
    view.x = (width - STAGE.width * view.scale) / 2;
    view.y = (height - STAGE.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align) {
    const font = `${size}px ${FONT}`;
    if (!context.font || context.font !== font) context.font = font;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'top';
    context.fillText(value, x, y);
  }

  function drawBackground(starField) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#05070d';
    context.fillRect(0, 0, canvas.width, canvas.height);

    const w = STAGE.width * view.scale;
    const h = STAGE.height * view.scale;
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    context.fillStyle = '#0b1020';
    context.fillRect(0, 0, STAGE.width, STAGE.height);

    // Starfield overlay.
    for (let i = 0; i < starField.length; i += 1) {
      const s = starField[i];
      const brightness = 0.4 + s.flicker * 0.6;
      context.fillStyle = `rgba(255, 255, 255, ${brightness * 0.7})`;
      context.fillRect(s.x, s.y, s.size, s.size);
    }
  }

  function drawTargets(targets, ship, scanRing) {
    for (const t of targets) {
      if (t.kind === 'star') continue;
      const cx = t.x;
      const cy = t.y;
      const color = colorFor(t);
      const radius = t.kind === 'planet' ? 12 : t.kind === 'asteroidField' ? 9 : 6;

      // Glow.
      context.fillStyle = 'rgba(255, 255, 255, 0.05)';
      context.beginPath();
      context.arc(cx, cy, radius + 10, 0, Math.PI * 2);
      context.fill();

      // Body.
      context.fillStyle = color;
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fill();

      // Ring for scanned cells.
      if (t.scanned) {
        context.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(cx, cy, radius + 4, 0, Math.PI * 2);
        context.stroke();
      }

      // Name and credits.
      context.fillStyle = '#eef1f5';
      const label = `${kindLabel(t)} ${t.name}`;
      context.font = `12px ${FONT}`;
      context.textAlign = 'center';
      context.textBaseline = 'bottom';
      const labelY = cy - radius - 8;
      const dist = Math.hypot(t.x - ship.x, t.y - ship.y);
      if (dist <= TARGET.readableDistance) {
        context.fillText(label, cx, labelY);
        context.fillStyle = '#9fb4e8';
        context.font = `11px ${FONT}`;
        if (t.scanned) {
          context.fillText(`${t.credits} cr`, cx, labelY - 15);
        } else {
          context.fillText('? cr', cx, labelY - 15);
        }
      }
    }

    // Scan ring.
    if (scanRing > 0) {
      context.strokeStyle = 'rgba(140, 180, 230, 0.7)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(ship.x, ship.y, SCAN.radius, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawAsteroids(asteroids) {
    for (const a of asteroids) {
      context.fillStyle = '#b8c2d4';
      context.beginPath();
      context.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#6f7a8f';
      context.lineWidth = 1;
      context.stroke();
    }
  }

  function drawShip(ship) {
    const { x, y, angle, radius } = ship;
    context.save();
    context.translate(x, y);
    context.rotate(angle);

    // Hull glow.
    context.shadowColor = 'rgba(150, 200, 255, 0.4)';
    context.shadowBlur = 8;
    context.fillStyle = '#7fc2e8';
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;

    // Body.
    context.fillStyle = '#cfe4ff';
    context.beginPath();
    context.arc(0, 0, radius * 0.75, 0, Math.PI * 2);
    context.fill();

    // Cockpit.
    context.fillStyle = '#f4f8ff';
    context.beginPath();
    context.arc(2, -2, radius * 0.4, 0, Math.PI * 2);
    context.fill();

    // Thruster nub.
    context.fillStyle = '#f6a84c';
    context.beginPath();
    context.arc(-radius * 0.7, 0, radius * 0.35, 0, Math.PI * 2);
    context.fill();

    context.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      const life = 1 - p.age / p.maxAge;
      const alpha = life * life;
      const size = p.size * (0.6 + life * 0.4);
      context.fillStyle = `hsla(${p.hue}, 80%, 70%, ${alpha})`;
      context.beginPath();
      context.arc(p.x, p.y, size, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHUD(state, best, mapped) {
    const top = 12;
    const left = 12;
    const line = 18;

    context.fillStyle = 'rgba(5, 7, 13, 0.7)';
    context.fillRect(0, 0, STAGE.width, 44);

    text(`Score ${state.score}`, left, top, 16, '#eef1f5', 'left');
    text(`Mapped ${state.mapped}`, left, top + line, 16, '#9fb4e8', 'left');
    text(`Fuel ${Math.floor(state.ship.fuel)}`, left, top + line * 2, 16, '#f6a84c', 'left');

    const right = STAGE.width - left;
    text(`Best ${best}`, right, top, 16, '#eef1f5', 'right');
    text(`Scans ${state.ship.scansSinceRefuel}`, right, top + line, 16, '#9fb4e8', 'right');
    const over = state.time > 0 && state.ship.fuel <= 0;
    text(over ? 'No fuel — sail to a star' : 'A D turn · W thrust · S brake · Space land', right, top + line * 2, 14, '#6b7a9e', 'right');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(5, 7, 13, 0.75)';
    context.fillRect(0, 0, STAGE.width, STAGE.height);
    text('Paused', STAGE.width / 2, STAGE.height / 2 - 20, 32, '#eef1f5', 'center');
    text('Press P or click to resume', STAGE.width / 2, STAGE.height / 2 + 14, 16, '#9fb4e8', 'center');
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    resize,
  };
}

function draw(ctx, state, screen, best, mapped, scanRing, starField) {
  drawBackground(starField);
  drawTargets(state.sector.cells, state.ship, scanRing);
  drawAsteroids(state.asteroids);
  drawShip(state.ship);
  drawParticles(state.particles);
  if (screen === SCREEN_PAUSED) drawPaused();
  else drawHUD(state, best, mapped);
}

export { draw };
