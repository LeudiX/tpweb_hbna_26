import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const SCHEME = 'scrypt';

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES).toString('hex');
  const derived = (await scrypt(password, salt, KEY_BYTES)) as Buffer;

  return `${SCHEME}$${salt}$${derived.toString('hex')}`;
}

export async function verifyPassword( password: string, storedHash: string | null | undefined): Promise<boolean> {
  if (!storedHash) return false;

  const [scheme, salt, hash] = storedHash.split('$');

  if (scheme !== SCHEME || !salt || !hash) return false;

  const expected = Buffer.from(hash, 'hex');
  const derived = (await scrypt(password, salt, expected.length)) as Buffer;

  return (
    expected.length === derived.length && timingSafeEqual(expected, derived)
  );
}
