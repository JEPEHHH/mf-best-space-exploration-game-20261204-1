// Scenic text for each target kind, used by the log and the help panel.
export const KINDS = {
  star: {
    label: 'Star',
    short: 'star',
    scanText: 'A quiet star. No deposits here, but your tanks refill when you dock.',
  },
  planet: {
    label: 'Planet',
    short: 'planet',
    scanText(state) {
      if (state.credits >= 320) return 'A rich world. Water, ore, and layered geology — worth sketching in the log.';
      if (state.credits >= 200) return 'A temperate planet. Dust, water traces, and signs of old currents.';
      return 'A cold rocky planet. Thin air, stubborn minerals, not much else yet.';
    },
  },
  asteroidField: {
    label: 'Asteroid field',
    short: 'belt',
    scanText() {
      return 'A drifting belt. Modest minerals and plenty of caution.';
    },
  },
  site: {
    label: 'Site',
    short: 'site',
    scanText(state) {
      if (state.credits >= 300) return 'Old wreckage or ruins. A small story and a useful find.';
      return 'A quiet site. Not much yet, but worth a landing if you are passing.';
    },
  },
};

export function planetName(random) {
  const start = ['Aether', 'Vega', 'Meridia', 'Gale', 'Octa', 'Lyra', 'Nova', 'Ember', 'Slate', 'Corona', 'Zephyr', 'Pallas', 'Drift', 'Terra', 'Orion', 'Helios', 'Kael', 'Vela'];
  const mid = ['', 'ris', 'mon', 'ia', 'ra', 'on', 'tor', 'par', 'an', 'or', 'mis', 'th', 'lix'];
  const end = [' Prime', ' Minor', ' Major', ' Station', ' Belt', ' Gate', '', ' Outpost', ' Ruins'];
  return pickRandom(start, random) + pickRandom(mid, random) + pickRandom(end, random);
}

function pickRandom(list, random) {
  return list[Math.floor(random() * list.length)];
}

export function describeSector(sector) {
  const parts = [];
  let stars = 0;
  let planets = 0;
  let belts = 0;
  let sites = 0;
  for (const cell of sector.cells) {
    if (cell.kind === 'star') stars += 1;
    else if (cell.kind === 'planet') planets += 1;
    else if (cell.kind === 'asteroidField') belts += 1;
    else sites += 1;
  }
  parts.push(`Sector map: ${stars} star${stars === 1 ? '' : 's'}, ${planets} planet${planets === 1 ? '' : 's'}, ${belts} belt${belts === 1 ? '' : 's'}, ${sites} site${sites === 1 ? '' : 's'}.`);
  return parts.join(' ');
}
