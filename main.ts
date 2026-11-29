// Tumbleworks hand-in program: copies game/ and screenshots/ from this
// repository into the output directory and writes a fresh dossier.json
// with buildDossier from vendor/makefun-game.ts.
//
// The output directory comes from MAKEFUN_OUTPUT_DIR, or /output when the
// variable is not set. The program runs twice and both runs write the
// same bytes: the output directory is wiped first, the copies are plain
// file copies, and dossier.json is written fresh here, never over a
// copied file.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});

// Written fresh, never over a copied file.
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`wrote ${outDir} (dossier ${dossier.length} bytes)`);
