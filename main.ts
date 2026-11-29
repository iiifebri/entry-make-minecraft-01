// Tumblequarry's hand-in: stage the static game and its screenshots into the output directory,
// then write dossier.json with make.fun's own builder. Node 22, standard library only, no network.
// The output depends on nothing but the repository's bytes, so two runs are byte-identical.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const bundled = ['game', 'screenshots'] as const;

/** Every file under `dir`, as POSIX paths relative to it, sorted so the copy order never varies. */
function filesUnder(dir: string): string[] {
  const found: string[] = [];
  const walk = (sub: string): void => {
    for (const entry of readdirSync(join(dir, sub), { withFileTypes: true })) {
      const path = sub === '' ? entry.name : `${sub}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) found.push(path);
    }
  };
  walk('');
  return found.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Copy one directory's files under the output root, keeping its tree and its exact bytes. */
function stageDir(name: string): void {
  const from = join(repoRoot, name);
  for (const path of filesUnder(from)) {
    const target = join(outputRoot, name, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readFileSync(join(from, path)));
  }
}

for (const name of bundled) stageDir(name);

const dossier = buildDossier(outputRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputRoot, 'dossier.json'), dossier);

const staged = bundled.map((name) => `${name}/ (${filesUnder(join(repoRoot, name)).length} files)`).join(', ');
console.log(`Tumblequarry staged into ${relative(repoRoot, outputRoot) || outputRoot}: ${staged}, dossier.json ${dossier.length} bytes`);
