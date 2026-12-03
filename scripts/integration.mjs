import { test } from 'node:test';
import { integrationTestName, testApiIntegration } from '../tools/api.integration.mjs';

test(integrationTestName, { timeout: 30_000 }, (context) =>
  testApiIntegration({
    onTestFinished: (cleanup) => context.after(cleanup),
    signal: context.signal,
  }),
);
