import type { Database, ShopUser } from '../types/models';

/**
 * On-device account rules and pure snapshot transforms. No cryptography here —
 * hashing lives in auth.ts (native module) so this file stays testable in Node.
 */

export function cleanUsername(username: string): string {
  return username.trim().replace(/\s+/g, ' ');
}

/** Returns an error message, or '' when the credentials are usable. */
export function validateCredentials(username: string, password: string): string {
  if (cleanUsername(username).length < 2) return 'Usernames need at least 2 characters.';
  if (password.length < 4) return 'Passwords need at least 4 characters.';
  return '';
}

/** Add a login to the shop (pure transform — run inside transact). Throws on duplicates. */
export function addUser(db: Database, user: ShopUser): Database {
  const name = cleanUsername(user.username).toLowerCase();
  if (db.users.some(u => cleanUsername(u.username).toLowerCase() === name)) throw new Error('That username is already taken.');
  return { ...db, users: [...db.users, user] };
}

/** Remove a login. The last one cannot be removed — that would leave a locked shop with no way in. */
export function removeUser(db: Database, id: string): Database {
  if (db.users.length <= 1) throw new Error('The last login cannot be removed while the login lock is on.');
  return { ...db, users: db.users.filter(u => u.id !== id) };
}

/** Change a user's password hash (pure transform — run inside transact). Also used for recovery-code resets. */
export function changePassword(db: Database, id: string, salt: string, passHash: string): Database {
  return { ...db, users: db.users.map(u => u.id === id ? { ...u, salt, passHash } : u) };
}

/** Normalize a typed recovery code: case- and spacing-insensitive ("ab cd-12" ≡ "ABCD-12…"). */
export function normalizeRecoveryCode(code: string): string {
  return code.trim().toUpperCase().replace(/[\s-]+/g, '');
}

/** Set or replace a user's recovery code hash (pure transform — run inside transact). */
export function setRecovery(db: Database, id: string, recoverySalt: string, recoveryHash: string): Database {
  return { ...db, users: db.users.map(u => u.id === id ? { ...u, recoverySalt, recoveryHash } : u) };
}
