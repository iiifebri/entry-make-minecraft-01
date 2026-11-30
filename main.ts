// Hands Tumblequarry in: copies game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR,
// or /output) and writes dossier.json there with make.fun's own dossier library. Node 22, no install,
// no network, and no timestamps or unseeded randomness: two runs write byte-identical output.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

for (const part of ['game', 'screenshots']) {
  mkdirSync(join(out, part), { recursive: true });
  cpSync(join(root, part), join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Tumblequarry handed in: ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
