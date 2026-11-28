// Hands in "Not On The Menu!" for make.fun's turkey-run-game-01 bounty (Node 22+, standard library
// only). The game is the static site in game/ (index.html, ES modules, a vendored three.js build);
// this program copies game/ and screenshots/ into the output directory and writes dossier.json, the
// summary the judge reads, with buildDossier from the kit's vendor/makefun-game.ts.
//
//   node main.ts                                   writes to /output (the grader's directory)
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play locally with `node serve.ts` and open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps (the same numbers the gate uses), so a local run refuses what it would. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** What is wrong with the inputs before anything is copied, one line each (empty when all is well). */
function checkInputs(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(here, 'game', 'index.html'))) problems.push('game/index.html is missing');
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort() : [];
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (3 or 4 are needed)`);
  for (const name of shots) {
    if (!/\.(jpe?g|png)$/i.test(name)) problems.push(`screenshots/${name} is not a .jpg or .png`);
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > CAPS.screenshots!.max_bytes!) problems.push(`screenshots/${name} is ${bytes} bytes (max ${CAPS.screenshots!.max_bytes})`);
  }
  return problems;
}

/**
 * Copy the game and its screenshots into `dir`. Earlier copies are removed first, so a reused
 * output directory never carries a file the repository no longer has into the dossier.
 */
function copyEntry(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of ['game', 'screenshots', 'dossier.json']) rmSync(join(dir, name), { recursive: true, force: true });
  cpSync(join(here, 'game'), join(dir, 'game'), { recursive: true });
  mkdirSync(join(dir, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(dir, 'screenshots'), { recursive: true });
}

/** Build and write dossier.json in `dir`; returns its size and the Game block's summary lines. */
function writeDossier(dir: string): { bytes: number; summary: string[] } {
  const dossier = buildDossier(dir, CAPS);
  writeFileSync(join(dir, 'dossier.json'), dossier);
  const json = new TextDecoder().decode(dossier);
  const body = (JSON.parse(json) as { text?: string }).text ?? '';
  const summary = body.split('\n').filter((line) => /^(Source files|Vendored files|Totals):/.test(line));
  return { bytes: Buffer.byteLength(json), summary };
}

function main(): void {
  const problems = checkInputs();
  if (problems.length > 0) {
    console.error(`main.ts: not handing in:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    process.exitCode = 1;
    return;
  }
  copyEntry(out);
  try {
    const { bytes, summary } = writeDossier(out);
    console.log(`main.ts: game/ and screenshots/ copied to ${out}, dossier.json written (${bytes} bytes)`);
    for (const line of summary) console.log(`  ${line}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at the first rule an entry breaks: its message names the file and the cap.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}

main();
