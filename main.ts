// main.ts — entrypoint: copy the playable game into the output folder and write dossier.json.
import { mkdirSync as ensureOut, writeFileSync, cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = import.meta.url;
const out = process.env.MAKEFUN_OUTPUT_DIR ?? join(process.cwd(), 'output');

ensureOut(out, { recursive: true });
cpSync(new URL('game', here), join(out, 'game'), { recursive: true });
if (existsSync(new URL('screenshots', here))) {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(new URL('screenshots', here), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: dossier.json not written — buildDossier:');
  console.error(`  ${err.message}`);
  process.exitCode = 1;
}
