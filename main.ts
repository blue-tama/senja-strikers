// Senja Strikers — the hand-in program for the make.fun soccer bounty.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier.
//
// Runs on Node 22 with the standard library only. It takes no arguments and
// reads nothing outside its own repository: the output directory is /output
// inside the grader, or $MAKEFUN_OUTPUT_DIR anywhere else.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));

function outputDir() {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) return resolve(fromEnv);
  return '/output';
}

function clearOutputDir(out: string): void {
  // Clear the entries inside the output directory, never the directory
  // itself: in the grader the output directory is /output, writable, but
  // its parent (/) is not writable by the non-root user the program runs
  // as, so removing /output itself fails with EACCES and the whole run
  // exits 1. Removing the entries inside it leaves the same clean state
  // a fresh directory would have, and a second run writes the same bytes.
  // (A stray non-directory at the output path is the one exception: it is
  // removed so the directory can be created, as before.)
  if (existsSync(out) && !lstatSync(out).isDirectory()) rmSync(out, { force: true });
  mkdirSync(out, { recursive: true });
  for (const entry of readdirSync(out)) {
    rmSync(join(out, entry), { recursive: true, force: true });
  }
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
  clearOutputDir(out);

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
