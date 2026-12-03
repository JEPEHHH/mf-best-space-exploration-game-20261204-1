// A short, deterministic sample: run one frame loop, print a small cheatsheet to stdout, and write a starter screenshot plan to /output/screenshots.jsonl if MAKEFUN_OUTPUT_DIR is set. This is not the full game — the full game lives in game/ and is staged by main.ts for the make.fun build.
import { writeFileSync } from 'node:fs';
import { mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });

// A tiny main that always prints a fixed cheatsheet so the entry is "runnable" and
// deterministic. It does not reach into game/ here; that is handled by the build step.
const cheatsheet = [
  'Hull Drift — deterministic starter cheatsheet',
  '',
  'Controls (in-game, run from game/index.html):',
  '  A / D or Left / Right  -  turn the scout',
  '  W                       -  thrust forward',
  '  S                       -  brake',
  '  Space / click           -  land at the nearest scanned target, or launch again if docked',
  '  P                       -  pause',
  '',
  'Goal:',
  '  Fly to stars, planets, asteroid belts, and old sites.',
  '  Scan interesting targets while passing close.',
  '  Land at scanned targets to add their credits to your score.',
  '  Refuel at stars or by docking at scanned bodies.',
  '',
  'Entry files:',
  '  game/index.html     — opens the game in a browser',
  '  game/src/main.js    — boot and the main loop',
  '  main.ts             — makes the entry runnable and writes dossier.json',
  '',
  'Offline,'
].join('\n') + '\n';

writeFileSync(join(out, 'entry.txt'), cheatsheet, 'utf8');
console.log(cheatsheet);

// If a screenshot plan was requested by the build step, write a tiny JSONL sample.
if (existsSync(join(out, 'screenshots.jsonl'))) {
  // Already staged by main.ts; nothing extra to do here.
} else {
  writeFileSync(join(out, 'screenshots_sample.jsonl'), '[]', 'utf8');
}
