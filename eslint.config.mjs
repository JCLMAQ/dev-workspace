import nx from '@nx/eslint-plugin';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      '.agents/**',
      '.angular/**',
      '.build/**',
      '.claude/skills/**',
      '.cursor/skills/**',
      '.devin/skills/**',
      '.nx/**',
      'dist/**',
      '**/generated/**',
      'libs/backend/database/src/contract.d.ts',
      'migrations/**',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['apps/**/*.ts', 'libs/**/*.ts'],
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': ['error', {
        depConstraints: [
          { sourceTag: 'scope:frontend', onlyDependOnLibsWithTags: ['scope:frontend', 'scope:shared'] },
          { sourceTag: 'scope:backend', onlyDependOnLibsWithTags: ['scope:backend', 'scope:shared'] },
          { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },
          { sourceTag: 'type:feature', notDependOnLibsWithTags: ['type:data'] },
        ],
      }],
    },
  },
];
