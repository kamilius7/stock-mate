import type { AuthAccount, AuthSnapshot, SignUpInput } from '../types/models';
import { sha256 } from '../utils/sha256';
import { newId } from './inventory';
import type { LocalStorageAdapter } from './repository';

// Device-local accounts only: no backend, no cloud sign-in. Passwords are never stored
// as plain text; each account keeps a random salt and an iterated SHA-256 digest.
// This is an on-device convenience lock, not a substitute for server-side authentication.
const key = 'stockmate.auth.v1';
const HASH_ROUNDS = 1000;
export function hashPassword(password: string, salt: string): string {
  let digest = sha256(`${salt}:${password}`);
  for (let round = 1; round < HASH_ROUNDS; round++) digest = sha256(`${digest}:${salt}`);
  return digest;
}
const makeSalt = () => `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const emptyAuth = (): AuthSnapshot => ({ version: 1, accounts: [], sessionEmail: null });

function validateAuthSnapshot(value: unknown): asserts value is AuthSnapshot {
  if (!value || typeof value !== 'object') throw new Error('Saved account data is unreadable. It has not been overwritten.');
  const auth = value as AuthSnapshot;
  if (auth.version !== 1 || !Array.isArray(auth.accounts) || (auth.sessionEmail !== null && typeof auth.sessionEmail !== 'string')) throw new Error('Saved account data is invalid. It has not been overwritten.');
  const ids = new Set<string>(); const emails = new Set<string>();
  for (const a of auth.accounts) {
    if (!a || typeof a.id !== 'string' || ids.has(a.id) || typeof a.firstName !== 'string' || !a.firstName.trim() || typeof a.lastName !== 'string' || !a.lastName.trim() || typeof a.email !== 'string' || !a.email || a.email !== normalizeEmail(a.email) || emails.has(a.email) || typeof a.salt !== 'string' || !a.salt || typeof a.passwordHash !== 'string' || !/^[0-9a-f]{64}$/.test(a.passwordHash) || !Number.isFinite(Date.parse(a.createdAt))) throw new Error('Saved account data is invalid. It has not been overwritten.');
    ids.add(a.id); emails.add(a.email);
  }
  if (auth.sessionEmail !== null && !emails.has(auth.sessionEmail)) throw new Error('Saved session is invalid. It has not been overwritten.');
}

export function signUp(snapshot: AuthSnapshot, input: SignUpInput): { auth: AuthSnapshot; account: AuthAccount } {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = normalizeEmail(input.email);
  if (!firstName) throw new Error('Enter your first name.');
  if (!lastName) throw new Error('Enter your last name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address, like name@example.com.');
  if (input.password.length < 8) throw new Error('Password must be at least 8 characters.');
  if (input.password.length > 128) throw new Error('Password must be 128 characters or fewer.');
  if (snapshot.accounts.some(a => a.email === email)) throw new Error('An account with this email already exists on this device. Log in instead.');
  const salt = makeSalt();
  const account: AuthAccount = { id: newId(), firstName, lastName, email, salt, passwordHash: hashPassword(input.password, salt), createdAt: new Date().toISOString() };
  return { auth: { ...snapshot, accounts: [...snapshot.accounts, account], sessionEmail: email }, account };
}

export function logIn(snapshot: AuthSnapshot, email: string, password: string): { auth: AuthSnapshot; account: AuthAccount } {
  const account = snapshot.accounts.find(a => a.email === normalizeEmail(email));
  if (!account || hashPassword(password, account.salt) !== account.passwordHash) throw new Error('Email or password is incorrect.');
  return { auth: { ...snapshot, sessionEmail: account.email }, account };
}

export function logOut(snapshot: AuthSnapshot): AuthSnapshot {
  return { ...snapshot, sessionEmail: null };
}

export function createAuthRepository(storage: LocalStorageAdapter) {
  let snapshot: AuthSnapshot | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  return {
    async load(): Promise<AuthSnapshot> {
      const raw = await storage.getItem(key);
      if (raw === null) {
        const fresh = emptyAuth();
        await storage.setItem(key, JSON.stringify(fresh));
        snapshot = fresh;
      } else {
        const parsed: unknown = JSON.parse(raw); validateAuthSnapshot(parsed); snapshot = parsed;
      }
      return snapshot;
    },
    transact<T>(change: (auth: AuthSnapshot) => { auth: AuthSnapshot; result: T }): Promise<{ auth: AuthSnapshot; result: T }> {
      const operation = queue.then(async () => {
        if (!snapshot) throw new Error('Account data is not loaded.');
        const next = change(snapshot);
        validateAuthSnapshot(next.auth);
        // Commit one complete snapshot before publishing any UI changes.
        await storage.setItem(key, JSON.stringify(next.auth));
        snapshot = next.auth;
        return next;
      });
      queue = operation.catch(() => undefined);
      return operation;
    },
  };
}
