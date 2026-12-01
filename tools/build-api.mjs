import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';

execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'apps/backend/nest-app/tsconfig.json'], {
  stdio: 'inherit',
});

const compiled = '.build/nest-app/apps/backend/nest-app/src';
await build({
  entryPoints: {
    main: compiled + '/main.js',
    'emit-schema': compiled + '/emit-schema.js',
    'auth.test': compiled + '/auth.test.js',
  },
  outdir: 'dist/apps/backend/nest-app',
  bundle: true,
  packages: 'external',
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: true,
});
