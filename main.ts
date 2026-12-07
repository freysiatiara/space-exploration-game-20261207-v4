// ECHOES OF THE VOID — packer: stage game/ + screenshots/ into the output
// directory and build dossier.json with the vendored make.fun library.
// Run from the repo root: MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
const repoRoot = dirname(fileURLToPath(import.meta.url));
const staged = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const stagedGame = join(staged, "game");
const stagedShots = join(staged, "screenshots");
mkdirSync(stagedGame, { recursive: true });
mkdirSync(stagedShots, { recursive: true });
cpSync(join(repoRoot, "game"), stagedGame, { recursive: true, force: true });
cpSync(join(repoRoot, "screenshots"), stagedShots, { recursive: true, force: true });
const caps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648 };
const dossierBytes = buildDossier(staged, caps);
writeFileSync(join(staged, "dossier.json"), dossierBytes);
console.log(`echoes packed: dossier ${dossierBytes.length} bytes -> ${staged}`);
// End of packer: game, screenshots and dossier now sit side by side.
