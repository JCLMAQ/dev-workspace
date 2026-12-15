import 'reflect-metadata';
import type { ExecutionContext } from '@nestjs/common';
import { expect, test, vi } from 'vitest';
import { hashPassword, UsersAdminGuard, verifyPassword } from '@workspace/backend-auth';
import { normalizeEmail } from '@workspace/shared-utils';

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

test('un hash importé incomplet ou invalide est refusé sans exception', async () => {
  const password = 'phrase de passe locale';
  const hash = await hashPassword(password);
  await expect(verifyPassword(password, hash.slice(0, -2))).resolves.toBe(false);
  await expect(verifyPassword(password, 'hash-invalide')).resolves.toBe(false);
});

test('le guard admin autorise uniquement les identifiants User configurés', () => {
  vi.stubEnv('USER_ADMIN_USER_IDS', ' user-admin, ,another-admin ');
  vi.stubEnv('USER_ADMIN_MEMBER_IDS', '42');
  const contextFor = (request: { userId?: string; memberId?: number }) => ({
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => request }),
  }) as ExecutionContext;

  try {
    const guard = new UsersAdminGuard();
    expect(guard.canActivate(contextFor({ userId: 'user-admin' }))).toBe(true);
    expect(guard.canActivate(contextFor({ userId: 'regular-user', memberId: 42 }))).toBe(false);
    expect(guard.canActivate(contextFor({ memberId: 42 }))).toBe(false);
    vi.stubEnv('USER_ADMIN_USER_IDS', '');
    expect(new UsersAdminGuard().canActivate(contextFor({ userId: 'user-admin' }))).toBe(false);
  } finally {
    vi.unstubAllEnvs();
  }
});
