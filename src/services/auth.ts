import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytesAsync } from 'expo-crypto';
import type { Database, ShopUser } from '../types/models';
import { newId } from './inventory';
import { cleanUsername, normalizeRecoveryCode, validateCredentials } from './users';

/**
 * Password and recovery-code hashing for on-device accounts: salted SHA-256,
 * no plaintext stored, nothing transmitted. These logins protect the shop from
 * other people holding the phone — they are not cloud identities.
 */

export async function hashPassword(salt: string, password: string): Promise<string> {
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}·${password}`);
}

async function newSalt(): Promise<string> {
  const bytes = await getRandomBytesAsync(16);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * A one-time recovery code like "K7M2-Q9XD" — unambiguous alphabet (no 0/O/1/I),
 * grouped for writing down. Shown once at creation; only its hash is stored.
 */
export async function generateRecoveryCode(): Promise<string> {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = await getRandomBytesAsync(8);
  const chars = Array.from(bytes, b => alphabet[b % alphabet.length]);
  return `${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

/** Salt + hash pair for storing a recovery code. */
export async function recoveryPair(code: string): Promise<{ salt: string; hash: string }> {
  const salt = await newSalt();
  return { salt, hash: await hashPassword(salt, normalizeRecoveryCode(code)) };
}

/** Validate credentials and build the user record (with recovery hash when a code is given). Throws user-facing errors. */
export async function makeUser(username: string, password: string, recoveryCode?: string): Promise<ShopUser> {
  const invalid = validateCredentials(username, password);
  if (invalid) throw new Error(invalid);
  const salt = await newSalt();
  const base: ShopUser = { id: newId(), username: cleanUsername(username), salt, passHash: await hashPassword(salt, password), createdAt: new Date().toISOString() };
  if (!recoveryCode) return base;
  const recovery = await recoveryPair(recoveryCode);
  return { ...base, recoverySalt: recovery.salt, recoveryHash: recovery.hash };
}

/** Returns the matching user, or null. One message for every failure — no hint about which part was wrong. */
export async function verifyUser(db: Database, username: string, password: string): Promise<ShopUser | null> {
  const name = cleanUsername(username).toLowerCase();
  const user = db.users.find(u => u.username.toLowerCase() === name);
  if (!user) return null;
  return (await hashPassword(user.salt, password)) === user.passHash ? user : null;
}

/** Check a typed recovery code against a user's stored hash. False when none was ever set. */
export async function verifyRecoveryCode(user: ShopUser, code: string): Promise<boolean> {
  if (!user.recoverySalt || !user.recoveryHash) return false;
  return (await hashPassword(user.recoverySalt, normalizeRecoveryCode(code))) === user.recoveryHash;
}
