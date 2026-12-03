import 'reflect-metadata';
import { expect, test } from 'vitest';
import { hashPassword, verifyPassword } from '../../../../libs/backend/auth/src';
import { normalizeEmail } from '../../../../libs/shared/utils/src';

test('le mot de passe est salé et la vérification rejette un mauvais mot de passe', async () => {
  const password = 'phrase de passe locale';
  const hash = await hashPassword(password);
  expect(hash).not.toBe(await hashPassword(password));
  expect(await verifyPassword(password, hash)).toBe(true);
  expect(await verifyPassword('incorrect', hash)).toBe(false);
});

test('la normalisation est identique pour inscription et connexion', () => {
  expect(normalizeEmail(' Member@Example.test ')).toBe('member@example.test');
});
