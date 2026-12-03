import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'nest-unit',
          include: ['dist/apps/backend/nest-app/*.test.js'],
        },
      },
      {
        test: {
          name: 'nest-e2e',
          include: ['tools/*.e2e.mjs'],
        },
      },
    ],
  },
});
