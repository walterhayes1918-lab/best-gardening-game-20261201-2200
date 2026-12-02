// main.ts — Sunpatch Garden entry program (make.fun program/v1).
//
// Copies game/ and screenshots/ from this repository into MAKEFUN_OUTPUT_DIR
// (default /output) and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Standard library only; runs on Node 22+ with no
// network and no install step.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The competition's dossier caps, exactly as the kit specifies them.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The kit's own ceilings bound these caps from above; refuse to run with a
// cap that would let an entry past the dossier's own limits.
if (CAPS.screenshots!.max > DOSSIER_MAX_IMAGES) throw new Error('caps exceed the dossier image limit');
if (CAPS.screenshots!.max_bytes > DOSSIER_MAX_BYTES) throw new Error('caps exceed the dossier byte limit');
if (CAPS.game_path_max_bytes! > GAME_PATH_MAX_BYTES) throw new Error('caps exceed the game path limit');
if (INDEX_HTML_MAX_BYTES <= 0) throw new Error('unusable index.html limit');

const repoRoot = resolve(join(fileURLToPath(import.meta.url), '..'));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// Start from a clean output directory so a second run writes identical bytes.
// Never remove outDir itself: in the grader /output is a root-owned mount
// point the entry user cannot remove/recreate/chmod, so clearing only the
// entries inside it is the only safe way to start clean.
if (existsSync(outDir)) {
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
}
mkdirSync(outDir, { recursive: true });

// Pre-flight: the entry is not an entry without its game and its screenshots.
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  console.error('refused: game/index.html is missing');
  process.exit(1);
}
if (!existsSync(join(repoRoot, 'screenshots'))) {
  console.error('refused: screenshots/ is missing');
  process.exit(1);
}
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Sunpatch Garden: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    // A refusal is the whole story: print it and fail the run.
    console.error(`dossier refused (${err.limit ?? 'input'}): ${err.message}`);
    process.exit(1);
  }
  throw err;
}
