import type { Database, Shop } from '../types/models';
import { createDemo } from './demo';

export interface LocalStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
const key = 'stockmate.database.v1';

/** How a first-time user starts their shop: labeled demo records or a clean, empty shop. */
export type StartMode = 'demo' | 'empty';

/** Upgrade older snapshots in place. v1 → v2: on-device login accounts were added (empty by default). */
function migrateSnapshot(value: unknown): unknown {
  const db = value as Database;
  if (db && typeof db === 'object' && db.version === 1 && !Array.isArray((db as { users?: unknown }).users)) return { ...db, version: 2, users: [] };
  return value;
}

function validateSnapshot(value: unknown): asserts value is Database {
  if (!value || typeof value !== 'object') throw new Error('Saved shop data is unreadable. It has not been overwritten.');
  const db = value as Database;
  const whole = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  if ((db.version !== 1 && db.version !== 2) || typeof db.demo !== 'boolean' || !db.shop || typeof db.shop.name !== 'string' || !db.shop.name.trim() || db.shop.currency !== 'XAF' || typeof db.shop.contact !== 'string' || typeof db.shop.address !== 'string' || !Array.isArray(db.products) || !Array.isArray(db.sales) || !Array.isArray(db.movements) || !whole(db.nextReceipt) || (db.version === 2 && !Array.isArray(db.users))) throw new Error('Saved shop data is invalid. It has not been overwritten.');
  const usernames = new Set<string>();
  for (const u of db.users ?? []) {
    if (!u || typeof u.id !== 'string' || typeof u.username !== 'string' || !u.username.trim() || usernames.has(u.username.trim().toLowerCase()) || typeof u.salt !== 'string' || !u.salt || typeof u.passHash !== 'string' || !u.passHash || !Number.isFinite(Date.parse(u.createdAt)) || (u.recoverySalt !== undefined && typeof u.recoverySalt !== 'string') || (u.recoveryHash !== undefined && typeof u.recoveryHash !== 'string')) throw new Error('Saved login data is invalid. It has not been overwritten.');
    usernames.add(u.username.trim().toLowerCase());
  }
  const ids = new Set<string>(); const names = new Set<string>();
  for (const p of db.products) {
    if (!p || typeof p.id !== 'string' || ids.has(p.id) || typeof p.name !== 'string' || !p.name.trim() || names.has(p.name.trim().toLowerCase()) || typeof p.category !== 'string' || !p.category.trim() || typeof p.sku !== 'string' || !whole(p.price) || p.price === 0 || !whole(p.quantity) || !whole(p.threshold) || (p.cost !== null && !whole(p.cost)) || (p.imageUri !== undefined && typeof p.imageUri !== 'string')) throw new Error('Saved product data is invalid. It has not been overwritten.');
    ids.add(p.id); names.add(p.name.trim().toLowerCase());
  }
  const receipts = new Set<string>();
  for (const sale of db.sales) {
    if (!sale || typeof sale.id !== 'string' || typeof sale.receiptNumber !== 'string' || receipts.has(sale.receiptNumber) || !Number.isFinite(Date.parse(sale.timestamp)) || !Array.isArray(sale.lines) || !sale.lines.length || !whole(sale.total) || sale.total !== sale.subtotal || !sale.shop || sale.shop.currency !== 'XAF' || typeof sale.shop.name !== 'string' || typeof sale.paymentMethod !== 'string' || typeof sale.demo !== 'boolean') throw new Error('Saved receipt data is invalid. It has not been overwritten.');
    let total = 0;
    for (const l of sale.lines) {
      if (!l || !ids.has(l.productId) || typeof l.name !== 'string' || !whole(l.quantity) || l.quantity === 0 || !whole(l.unitPrice) || (l.unitCost !== null && !whole(l.unitCost)) || !whole(l.lineTotal) || l.lineTotal !== l.unitPrice * l.quantity) throw new Error('Saved sale line is invalid. It has not been overwritten.');
      total += l.lineTotal;
    }
    if (sale.total !== total) throw new Error('Saved sale total is invalid. It has not been overwritten.');
    receipts.add(sale.receiptNumber);
  }
  for (const m of db.movements) {
    if (!m || !ids.has(m.productId) || typeof m.id !== 'string' || !Number.isFinite(Date.parse(m.timestamp)) || !Number.isSafeInteger(m.delta) || !whole(m.resultingQuantity) || typeof m.reason !== 'string' || typeof m.note !== 'string') throw new Error('Saved stock history is invalid. It has not been overwritten.');
  }
}

/** A clean first-launch shop: no products, sales or movements; receipts start at SM-01001. */
export function createEmpty(shop: Shop): Database {
  return { version: 2, demo: false, shop, products: [], sales: [], movements: [], nextReceipt: 1001, users: [] };
}

/** The labeled demo shop, personalized with the owner's shop details for receipts. */
export function createDemoShop(shop: Shop): Database {
  const demo = createDemo();
  return { ...demo, shop };
}

export function createRepository(storage: LocalStorageAdapter) {
  let snapshot: Database | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  return {
    /**
     * Returns the saved shop, or `null` when the app has never been set up on this device
     * (first launch). Corrupt or unreadable data throws and is never silently overwritten.
     */
    async load(): Promise<Database | null> {
      const raw = await storage.getItem(key);
      if (raw === null) { snapshot = null; return null; }
      const parsed: unknown = migrateSnapshot(JSON.parse(raw)); validateSnapshot(parsed); snapshot = parsed;
      return snapshot;
    },
    /** First-launch setup: create the shop snapshot and persist it as one complete write. */
    async createShop(shop: Shop, mode: StartMode): Promise<Database> {
      const next = mode === 'demo' ? createDemoShop(shop) : createEmpty(shop);
      validateSnapshot(next);
      await storage.setItem(key, JSON.stringify(next));
      snapshot = next;
      return next;
    },
    /** Erase every local record. The next load starts first-launch setup again. */
    async reset(): Promise<void> {
      await storage.removeItem(key);
      snapshot = null;
    },
    /**
     * Replace the whole shop with a backup snapshot (manual sync/restore).
     * The backup is fully validated first; an invalid file changes nothing.
     */
    async restore(raw: unknown): Promise<Database> {
      const migrated = migrateSnapshot(raw);
      try { validateSnapshot(migrated); } catch { throw new Error('This file is not a valid StockMate backup. Your current shop was not changed.'); }
      const backup = migrated;
      await storage.setItem(key, JSON.stringify(backup));
      snapshot = backup;
      return backup;
    },
    transact<T>(change: (db: Database) => { db: Database; result: T }): Promise<{ db: Database; result: T }> {
      const operation = queue.then(async () => {
        if (!snapshot) throw new Error('Shop data is not loaded.');
        const next = change(snapshot);
        validateSnapshot(next.db);
        // Commit one complete snapshot before publishing any UI changes.
        await storage.setItem(key, JSON.stringify(next.db));
        snapshot = next.db;
        return next;
      });
      queue = operation.catch(() => undefined);
      return operation;
    },
  };
}
