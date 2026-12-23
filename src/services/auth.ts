import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytesAsync } from 'expo-crypto';
import type { Database, ShopUser } from '../types/models';
import { newId } from './inventory';
import { cleanUsername, validateCredentials } from './users';

/**
 * Password hashing for on-device accounts: salted SHA-256, no plaintext stored,
 * nothing transmitted. These logins protect the shop from other people holding
 * the phone — they are not cloud identities.
 */

export async function hashPassword(salt: string, password: string): Promise<string> {
  return digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}·${password}`);
}

async function newSalt(): Promise<string> {
  const bytes = await getRandomBytesAsync(16);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/** Validate credentials and build the user record. Throws user-facing errors. */
export async function makeUser(username: string, password: string): Promise<ShopUser> {
  const invalid = validateCredentials(username, password);
  if (invalid) throw new Error(invalid);
  const salt = await newSalt();
  return { id: newId(), username: cleanUsername(username), salt, passHash: await hashPassword(salt, password), createdAt: new Date().toISOString() };
}

/** Returns the matching user, or null. One message for every failure — no hint about which part was wrong. */
export async function verifyUser(db: Database, username: string, password: string): Promise<ShopUser | null> {
  const name = cleanUsername(username).toLowerCase();
  const user = db.users.find(u => u.username.toLowerCase() === name);
  if (!user) return null;
  return (await hashPassword(user.salt, password)) === user.passHash ? user : null;
}
