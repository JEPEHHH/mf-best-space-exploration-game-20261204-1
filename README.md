# Hull Drift

A small, offline space exploration game you run locally and open in a browser.

Play: open `game/index.html` in a browser.
Run the deterministic entry: `node main.ts` (writes `/output/entry.txt` and `dossier.json`).

What it is: fly a scout between stars, planets, asteroid belts, and old sites. Scan them while passing, then land to add their credits to your score and to your map. Refuel at stars or by docking at a scanned body.

Builds: this repo is shaped for make.fun. `main.ts` copies `game/` into the output folder and writes `dossier.json`.

License: MIT, 2026, jepehhh (see LICENSE).
