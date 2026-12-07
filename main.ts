// Senja Strikers — the hand-in program for the make.fun soccer bounty.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier.
//
// Runs on Node 22 with the standard library only. It takes no arguments and
// reads nothing outside its own repository: the output directory is /output
// inside the grader, or $MAKEFUN_OUTPUT_DIR anywhere else.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));

function outputDir() {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) return resolve(fromEnv);
  return '/output';
}

function copyEntryTree(sourceDir, targetDir) {
  // Copy every file and directory, preserving the tree exactly. The
  // dossier is deterministic because the files' bytes are the input, and
  // buildDossier reads them back from the output directory itself.
  cpSync(sourceDir, targetDir, { recursive: true, dereference: false });
}

function main() {
  const out = outputDir();
  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');

  if (!existsSync(gameSource)) throw new Error('senja-strikers: no game/ directory in the repository');
  if (!existsSync(shotsSource)) throw new Error('senja-strikers: no screenshots/ directory in the repository');

  // Start from a clean output directory so a second run writes the same
  // bytes as the first: nothing stale survives between runs.
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  copyEntryTree(gameSource, join(out, 'game'));
  copyEntryTree(shotsSource, join(out, 'screenshots'));

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`senja-strikers: wrote ${out} (dossier.json ${dossier.length} bytes)`);
}

main();
