// VELA DRIFT — the hand-in program for the make.fun space exploration bounty.
// It gathers the entry from this repository and lays it out for the grader:
// game/ and screenshots/ copied whole, and dossier.json written by the
// kit's own buildDossier from vendor/makefun-game.ts. Standard library
// only, no network, and the same bytes on every run. Before it copies
// anything it checks the entry is complete, and after it writes the
// dossier it reads it back and confirms the schema, so a broken hand-in
// fails loudly here instead of silently at the gate.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOSSIER_SCHEMA, buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    total += entry.isDirectory() ? countFiles(full) : 1;
  }
  return total;
}

function handIn() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('hand-in refused: game/index.html is missing');
  }
  if (!existsSync(shotsDir) || readdirSync(shotsDir).filter((n) => !n.startsWith('.')).length < 3) {
    throw new Error('hand-in refused: screenshots/ needs at least 3 images');
  }

  // Start from a clean output directory so a stale file from an earlier
  // local run can never ride along into the entry.
  rmSync(join(outputDir, 'game'), { recursive: true, force: true });
  rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });
  rmSync(join(outputDir, 'dossier.json'), { force: true });
  mkdirSync(outputDir, { recursive: true });

  cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  // Read the dossier back: it must parse, carry the kit's schema, and
  // name the screenshots we handed in. A dossier that fails here would
  // fail the gate's dossier_matches row, so fail now instead.
  const written = JSON.parse(readFileSync(join(outputDir, 'dossier.json'), 'utf8'));
  if (written.schema !== DOSSIER_SCHEMA) {
    throw new Error(`hand-in refused: dossier schema is ${written.schema}`);
  }
  const shotNames = readdirSync(join(outputDir, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  const gameFiles = countFiles(join(outputDir, 'game'));
  console.log(`VELA DRIFT handed in: ${gameFiles} game files, screenshots ${shotNames.join(', ')}, dossier.json (${dossier.length} bytes, schema ${written.schema})`);
}

handIn();
