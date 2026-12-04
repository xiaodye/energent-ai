import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(rootDir, 'node_modules', 'occt-import-js', 'dist');
const targetDir = path.join(rootDir, 'public', 'occt');

if (!existsSync(sourceDir)) {
  process.exit(0);
}

mkdirSync(targetDir, { recursive: true });

for (const fileName of ['occt-import-js.js', 'occt-import-js.wasm']) {
  const src = path.join(sourceDir, fileName);
  const dest = path.join(targetDir, fileName);
  if (existsSync(src)) {
    copyFileSync(src, dest);
  }
}
