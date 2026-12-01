import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashPassword, verifyPassword } from '../../../../libs/backend/auth/src';
import { normalizeEmail } from '../../../../libs/shared/utils/src';

test('le mot de passe est salé et la vérification rejette un mauvais mot de passe', async () => {
  const password = 'phrase de passe locale';
  const hash = await hashPassword(password);
  assert.notEqual(hash, await hashPassword(password));
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword('incorrect', hash), false);
});

test('la normalisation est identique pour inscription et connexion', () => {
  assert.equal(normalizeEmail(' Member@Example.test '), 'member@example.test');
});
