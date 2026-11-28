// Gobble Run 2 — a side-scrolling turkey escape game, and the program that hands it in.
//
// You are the turkey, and Thanksgiving is coming. The farmer is right behind you with a
// pitchfork, so you run: jump the hay bales, the fences, the glowing ovens and the
// scarecrows, slide under the flying carving knives, and grab the corn scattered along the
// way. A second jump mid-air — a flap of the wings — saves you when the first jump falls
// short, and every obstacle you clear builds your dodge combo, up to five times the points.
// Pumpkin pie shields you from one hit, hot sauce makes you fast and untouchable for a
// while, and a golden feather pulls the corn to you. You have four lives; each hit costs
// one and lets the farmer close in, while every dodge, milestone and power-up pushes him
// back. Reach the forest 1,500 metres away and you escape.
//
// The game opens on a title screen, plays with a HUD of score, distance, lives and combo,
// and ends on a caught screen or an escaped screen, both with a restart. It is plain
// static files — game/index.html and its modules — that load offline in a desktop browser
// with no network request. To play it locally, run `node serve.ts` in this directory and
// open http://localhost:8080.
//
// This file is the entrypoint the grader runs. It copies game/ and screenshots/ from
// beside itself into the output directory — /output by default, or the directory named by
// the MAKEFUN_OUTPUT_DIR environment variable — and writes dossier.json there, the summary
// the judge reads, built by the vendored make.fun library from the copied files.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The directory this file lives in: game/ and screenshots/ sit beside it.
const here = fileURLToPath(new URL('.', import.meta.url));

// Where the entry goes: /output, unless MAKEFUN_OUTPUT_DIR says otherwise.
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty, from the competition kit's RULES.txt:
// the dossier text holds at most 163,840 UTF-8 bytes (160 KiB); screenshots/ holds at
// most 4 images, each at most 256 KiB; game/ holds at most 993 files and directories in
// all, at most 48 MiB of files, and no path longer than 1,000 UTF-8 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
