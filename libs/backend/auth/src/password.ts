import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64) as Buffer;
  return salt + ':' + key.toString('hex');
}

export async function verifyPassword(password: string, hash: string) {
  const match = /^([a-f0-9]{32}):([a-f0-9]{128})$/i.exec(hash);
  const salt = match?.[1] ?? '0'.repeat(32);
  const encoded = match?.[2] ?? '0'.repeat(128);
  const key = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(key, Buffer.from(encoded, 'hex')) && match !== null;
}
