import { rmSync } from 'node:fs';
import { build } from 'esbuild';
await build({
  entryPoints: ['apps/api/app.ts'],
  outfile: 'dist/api/index.mjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  packages: 'external',
  minify: true,
});

for (const file of ['index.html', 'index.csr.html'])
  rmSync('dist/resortos/browser/' + file, { force: true });
