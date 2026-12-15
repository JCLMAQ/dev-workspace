import { createHash, randomBytes } from 'node:crypto';

export function randomToken() {
  return randomBytes(32).toString('hex');
}

export function tokenDigest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
