import nx from '@nx/eslint-plugin';
import tseslint from 'typescript-eslint';

import angular from 'angular-eslint';
import ngrx from '@ngrx/eslint-plugin';
import frontend from './tools/eslint/frontend.mjs';

function warnings(...configs) {
  const rules = Object.assign({}, ...configs.flat().map(config => config.rules));
  return Object.fromEntries(Object.entries(rules).map(([name, value]) => [
    name, Array.isArray(value) ? ['warn', ...value.slice(1)] : 'warn',
  ]));
}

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
      'prisma/migrations/**',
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
  {
    files: ['{apps,libs}/frontend/**/*.ts'],
    plugins: { '@angular-eslint': angular.tsPlugin, '@ngrx': ngrx, workspace: frontend },
    processor: angular.processInlineTemplates,
    rules: warnings(angular.configs.tsRecommended, ngrx.configs.signals),
  },
  {
    files: ['{apps,libs}/frontend/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'workspace/component-api': 'warn',
      'workspace/component-size': 'warn',
    },
  },
  {
    files: ['libs/frontend/features/src/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'workspace/feature-view': 'error',
      'workspace/signalstore-structure': 'error',
      'workspace/toolkit-mutations': 'error',
    },
  },
  {
    files: ['{apps,libs}/frontend/**/*.{store,coordinator}.ts', 'libs/frontend/features/src/**/store/*-store*.ts'],
    rules: { 'max-lines': ['warn', { max: 400, skipBlankLines: true, skipComments: true }] },
  },
  {
    files: ['{apps,libs}/frontend/**/*.html'],
    languageOptions: { parser: angular.templateParser },
    plugins: { '@angular-eslint/template': angular.templatePlugin },
    rules: warnings(angular.configs.templateRecommended, angular.configs.templateAccessibility),
  },
];
