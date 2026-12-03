import 'dotenv/config';
import { test } from 'vitest';
import { integrationTestName, testApiIntegration } from './api.integration.mjs';

test(integrationTestName, { timeout: 30_000 }, testApiIntegration);
