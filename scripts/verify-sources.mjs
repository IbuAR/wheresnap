// Rebuilds the Firefox add-on from the sources ZIP alone and compares it, byte for byte,
// with the build the ZIP was made from. Run after `pnpm zip:firefox`.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const built = resolve('.output/firefox-mv3');
const sources = readdirSync('.output').find((f) => f.endsWith('-sources.zip'));
if (!sources) throw new Error('No sources ZIP. Run `pnpm zip:firefox` first.');

const dir = mkdtempSync(join(tmpdir(), 'wheresnap-sources-'));
const files = (root) =>
  readdirSync(root, { recursive: true })
    .map((f) => join(root, f))
    .filter((f) => statSync(f).isFile())
    .map((f) => relative(root, f))
    .sort();
const run = (command, args) => execFileSync(command, args, { cwd: dir, stdio: 'inherit' });

try {
  run('unzip', ['-q', resolve('.output', sources)]);
  run('pnpm', ['install', '--frozen-lockfile']);
  run('pnpm', ['run', 'build:firefox']);
  const rebuilt = join(dir, '.output/firefox-mv3');
  const [a, b] = [files(built), files(rebuilt)];
  const different = [...new Set([...a, ...b])].filter((f) => !a.includes(f) || !b.includes(f) || !readFileSync(join(built, f)).equals(readFileSync(join(rebuilt, f))));
  if (different.length) {
    console.error(`The rebuild differs in: ${different.join(', ')}`);
    process.exitCode = 1;
  } else {
    console.log(`The sources rebuild to the same ${a.length} files.`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
