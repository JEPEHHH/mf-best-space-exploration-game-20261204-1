// Boot, the main loop, the three screens, and the screenshot staging used by shots.json.
import { BEST_KEY, TARGET, STAGE } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_LANDED, EVENT_SCANNED, EVENT_SCANNED_GOOD, EVENT_NO_FUEL, EVENT_OUT_OF_MAP } from './world.js';
import { ACTION_LAND, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { buildHelpText, describeSector } from './narrative.js';

const MAX_FRAME = 0.25;
const STAR_COUNT = 140;

function starField(random) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: random() * STAGE.width,
      y: random() * STAGE.height,
      size: 1 + random() * 2,
      flicker: 0.3 + random() * 0.7,
      phase: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.6,
    });
  }
  return stars;
}

function runGame(params, canvas, status, world, renderer, stars, best) {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let scanRing = 0;
  let scanTimer = 0;
  let accumulator = 0;
  let last = performance.now();
  let pauseTimer = 0;

  const targetEl = document.getElementById('targetField');
  const fuelEl = document.getElementById('fuel');
  const scoreEl = document.getElementById('score');
  const mappedEl = document.getElementById('mapped');
  const placeEl = document.getElementById('place');
  const helpBtn = document.getElementById('helpBtn');
  const helpPanel = document.getElementById('helpPanel');
  const helpText = document.getElementById('helpText');
  const helpClose = document.getElementById('helpClose');
  const logList = document.getElementById('logList');

  function announce(message) {
    status.textContent = message;
  }

  function refreshHUD() {
    fuelEl.textContent = Math.floor(world.state.ship.fuel);
    scoreEl.textContent = world.state.score;
    mappedEl.textContent = world.state.mapped;
    placeEl.textContent = world.state.running ? 'in flight' : 'landed';
    const nearest = world.nearestTarget(world.state.ship);
    if (nearest.target) {
      const dist = nearest.dist.toFixed(0);
      const scanned = nearest.target.scanned ? 'scanned' : 'unread';
      targetEl.innerHTML = `<b>${nearest.target.name}</b> · ${kindName(nearest.target.kind)} · ${dist} px away · ${scanned}`;
    } else {
      targetEl.innerHTML = `<b>None</b> — sail to a planet or site.`;
    }
  }

  function kindName(kind) {
    if (kind === 'star') return 'star';
    if (kind === 'planet') return 'planet';
    if (kind === 'asteroidField') return 'belt';
    return 'site';
  }

  function paintLog() {
    logList.innerHTML = '';
    for (const entry of world.log) {
      const item = document.createElement('div');
      item.className = 'row';
      const target = world.sector.cells.find((c) => c.name === entry.target.name && c.x === entry.target.x && c.y === entry.target.y);
      const credits = target ? target.credits : 0;
      const scanned = target && target.scanned ? 'scanned' : 'unread';
      item.innerHTML = `<span>Landed ${entry.target.name}</span><span>${credits} cr · ${scanned}</span>`;
      logList.appendChild(item);
    }
  }

  function showHelp() {
    helpText.innerHTML = buildHelpText(world.sector, describeSector(world.sector));
    helpPanel.hidden = false;
  }

  function hideHelp() {
    helpPanel.hidden = true;
  }

  helpBtn.addEventListener('click', showHelp);
  helpClose.addEventListener('click', hideHelp);
  document.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && !helpPanel.hidden) {
      hideHelp();
    }
  });

  function startGame() {
    world.reset();
    scanRing = 0;
    scanTimer = 0;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Hull Drift — set sail. Land at a star to refill; scan planets and sites for credits.');
    refreshHUD();
    paintLog();
  }

  function endGame() {
    screen = SCREEN_TITLE;
    if (world.state.score > best) {
      best = world.state.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // storage may be unavailable
      }
    }
    announce(`Game over — score ${world.state.score}. Best ${best}.`);
    refreshHUD();
    paintLog();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_LAND) {
      if (screen === SCREEN_TITLE) startGame();
      else if (world.state.ship.landed && world.state.ship.landingTarget) {
        // Ending a landing early is not allowed; keep the landing unless on the title screen.
      } else if (!world.state.ship.landed && !world.state.ship.landingTarget) {
        // Find the nearest target within landing range.
        const nearest = world.nearestTarget(world.state.ship);
        if (nearest.target && nearest.dist <= TARGET.readableDistance) {
          world.startLanding(nearest.target);
        }
      } else {
        // Already targeting or landed; do nothing on space-bar spam.
      }
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Resumed.');
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(1 / 60, { thrust: false, brake: false, left: false, right: false });
      return;
    }
    const inputState = {
      thrust: input.thrust(),
      brake: input.brake(),
      left: input.left(),
      right: input.right(),
    };
    const events = world.step(1 / 60, inputState);
    scanTimer -= 1 / 60;
    if (scanRing > 0) {
      scanRing -= 1 / 60;
      if (scanRing < 0) scanRing = 0;
    }
    if (world.state.ship.landed && events & EVENT_LANDED) {
      endGame();
    }
    if (events & EVENT_NO_FUEL) {
      // No fuel — nothing bad, just a hint already in HUD.
    }
    if (events & EVENT_OUT_OF_MAP) {
      // Already clamped in world; keep flying.
    }
    refreshHUD();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameTime = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += frameTime;

    // Star twinkle: keep the starfield visually lively.
    for (const s of stars) {
      s.flicker = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(s.phase + now * 0.001 * s.speed));
    }

    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= 1 / 60) {
        step();
        accumulator -= 1 / 60;
      }
    } else {
      accumulator = 0;
    }

    if (screen === SCREEN_PLAY) {
      renderer.draw(world.state, screen, best, world.state.mapped, scanRing, stars);
    } else if (screen === SCREEN_PAUSED) {
      renderer.draw(world.state, screen, best, world.state.mapped, scanRing, stars);
    } else {
      renderer.draw(world.state, screen, best, world.state.mapped, 0, stars);
    }
  }

  // Pause when the tab is hidden — the ship should not drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  refreshHUD();
  paintLog();
  announce('Hull Drift — Space Exploration. Press Space or click to start.');
  requestAnimationFrame(frame);
}

function runShot(name, params, canvas, world, renderer, stars) {
  const scenes = {
    start: () => {
      world.reset();
      for (let i = 0; i < STAGE.height * 0.18; i += 1 / 60) {
        world.step(1 / 60, { thrust: false, brake: false, left: false, right: false });
      }
      return { screen: SCREEN_TITLE, best: 0 };
    },
    play: () => {
      world.reset();
      let alive = true;
      for (let i = 0; i < 3600 && alive; i += 1 / 60) {
        const events = world.step(1 / 60, {
          thrust: true,
          brake: false,
          left: i % 2 < 1 ? -1 : 1,
          right: i % 2 < 1 ? 1 : -1,
        });
        if (events & EVENT_NO_FUEL) alive = false;
        if (events & EVENT_OUT_OF_MAP) alive = false;
        if (world.state.ship.landed) alive = false;
      }
      const over = !world.state.running || !world.state.ship.landed;
      return { screen: over ? 'title' : SCREEN_PLAY, best: world.state.score };
    },
    end: () => {
      world.reset();
      for (let i = 0; i < 1200; i += 1 / 60) {
        world.step(1 / 60, { thrust: true, brake: false, left: 1, right: -1 });
      }
      return { screen: SCREEN_TITLE, best: world.state.score };
    },
  };
  const scene = scenes[name]();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.state.mapped, 0, stars);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);
const stars = starField(random);

const canvas = document.getElementById('stage');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

const best = readBest();

if (shot) runShot(shot, params, canvas, world, renderer, stars);
else runGame(params, canvas, status, world, renderer, stars, best);
