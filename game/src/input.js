// Input from keyboard and pointer: hold A/D or Left/Right to turn, tap W to thrust, S to brake, Space to land or launch, P to pause.
export const ACTION_LAND = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const THRUST = new Set(['KeyW']);
const BRAKE = new Set(['KeyS']);
const LAND = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput() {
  let left = false;
  let right = false;
  let thrust = false;
  let brake = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (THRUST.has(event.code)) thrust = true;
    else if (BRAKE.has(event.code)) brake = true;
    else if (LAND.has(event.code)) {
      if (!event.repeat) actions |= ACTION_LAND;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (THRUST.has(event.code)) thrust = false;
    else if (BRAKE.has(event.code)) brake = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    thrust = false;
    brake = false;
  });
  window.addEventListener('pointerdown', () => {
    actions |= ACTION_LAND;
  });

  return {
    left() { return left; },
    right() { return right; },
    thrust() { return thrust; },
    brake() { return brake; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
