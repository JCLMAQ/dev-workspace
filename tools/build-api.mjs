import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import tsconfig from '../tsconfig.base.json' with { type: 'json' };

execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'apps/backend/nest-app/tsconfig.json'], {
  stdio: 'inherit',
});

const outDir = '.build/nest-app';
const compiled = outDir + '/apps/backend/nest-app/src';
// TypeScript leaves path aliases in the emitted JavaScript.
const alias = Object.fromEntries(
  Object.entries(tsconfig.compilerOptions.paths)
    .filter(([, [source]]) => /^\.\/libs\/(backend|shared)\//.test(source))
    .map(([name, [source]]) => [name, './' + outDir + '/' + source.slice(2, -3) + '.js']),
);
await build({
  entryPoints: {
    main: compiled + '/main.js',
    'emit-schema': compiled + '/emit-schema.js',
    'auth.test': compiled + '/auth.test.js',
  },
  outdir: 'dist/apps/backend/nest-app',
  bundle: true,
  alias,
  packages: 'external',
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: true,
});
