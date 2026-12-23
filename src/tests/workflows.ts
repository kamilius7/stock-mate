import assert from 'node:assert/strict';
import { createDemo } from '../services/demo';
import { saveProduct, changeStock, deleteProduct } from '../services/inventory';
import { cartLines, filterSales, integer, largeChange, money, stockStatus, summary } from '../services/calculations';
import { recordSale } from '../services/sales';
import { createEmpty, createRepository, type LocalStorageAdapter } from '../services/repository';
import { addUser, changePassword, normalizeRecoveryCode, removeUser, setRecovery, validateCredentials } from '../services/users';
import { buildWorkbook, salesRows, stockRows, toCsv } from '../services/reportData';
import * as XLSX from 'xlsx';
import type { Shop } from '../types/models';

function memoryStorage(initial: string | null = null) {
  const memory = { saved: initial as string | null, fail: false };
  const adapter: LocalStorageAdapter = {
    getItem: async () => memory.saved,
    setItem: async (_key: string, value: string) => { if (memory.fail) throw new Error('Disk full'); memory.saved = value; },
    removeItem: async () => { memory.saved = null; },
  };
  return { memory, adapter };
}

async function check() {
  let db = createDemo();
  assert.ok(db.products.some(p => stockStatus(p) === 'Out of stock'));
  assert.ok(db.products.some(p => stockStatus(p) === 'Low stock'));
  assert.equal(summary(db.sales).profit, null);
  assert.equal(summary(db.sales).incomplete, true);
  assert.equal(summary(filterSales(db.sales, 'today')).incomplete, false);
  assert.equal(money(1500), '1,500 XAF');
  assert.ok(Number.isNaN(integer('1.5'))); assert.ok(Number.isNaN(integer('-1'))); assert.ok(Number.isNaN(integer('')));
  assert.ok(largeChange(100, 1));
  const input = { name: 'Test product', category: 'Pantry', price: 1500, cost: 1000, quantity: 5, threshold: 3, sku: 'TEST-123' };
  const added = saveProduct(db, input); db = added.db; const id = added.id;
  assert.equal(db.movements.at(-1)?.reason, 'Opening stock');
  assert.throws(() => saveProduct(db, { ...input, name: ' TEST PRODUCT ' }), /already exists/);
  assert.throws(() => saveProduct(db, { ...input, name: '' }), /name/);
  assert.throws(() => saveProduct(db, { ...input, name: 'another', price: 0 }), /Selling price/);
  assert.throws(() => saveProduct(db, { ...input, name: 'another', quantity: 1.5 }), /Stock quantity/);
  db = changeStock(db, id, 8, 'Delivery', 'Supplier A', 5, 1100);
  assert.equal(db.products.find(p => p.id === id)?.quantity, 13);
  assert.equal(db.products.find(p => p.id === id)?.cost, 1100);
  assert.throws(() => changeStock(db, id, 1, 'Delivery', '', 5), /Stock changed/);
  db = changeStock(db, id, -2, 'Damaged / expired', 'Damaged', 13);
  db = changeStock(db, id, 1, 'Customer return', 'Resellable', 11);
  db = changeStock(db, id, -2, 'Count correction', 'Counted ten', 12);
  assert.equal(db.products.find(p => p.id === id)?.quantity, 10);
  assert.throws(() => changeStock(db, id, -11, 'Damaged / expired', '', 10), /Resulting quantity/);
  assert.throws(() => changeStock(db, id, -1, 'Delivery', '', 10), /adds stock/);
  const cart = { [id]: 3 }; const reviewed = cartLines(db.products, cart);
  const result = recordSale(db, cart, 'Mobile money', reviewed); db = result.db;
  assert.equal(db.products.find(p => p.id === id)?.quantity, 7);
  assert.equal(result.sale.total, 4500); assert.equal(summary([result.sale]).profit, 1200);
  assert.equal(db.movements.at(-1)?.saleId, result.sale.id);
  assert.equal(db.sales.find(s => s.id === result.sale.id)?.receiptNumber, result.sale.receiptNumber);
  assert.equal(new Set(db.sales.map(s => s.receiptNumber)).size, db.sales.length);
  assert.throws(() => cartLines(db.products, { [id]: 8 }), /only 7/);
  const edited = saveProduct(db, { ...input, quantity: 7, price: 2000, cost: 1500 }, id).db;
  assert.equal(edited.sales[0].lines[0].unitPrice, 1500);
  assert.equal(edited.sales[0].lines[0].unitCost, 1100);
  assert.throws(() => recordSale(edited, cart, 'Cash', reviewed), /changed/);
  const unknownCost = saveProduct(edited, { ...input, name: 'No cost item', quantity: 1, cost: null });
  const unknownCart = { [unknownCost.id]: 1 };
  const unknown = recordSale(unknownCost.db, unknownCart, 'Cash', cartLines(unknownCost.db.products, unknownCart));
  assert.equal(summary([unknown.sale]).profit, null);
  const remaining = cartLines(edited.products, { [id]: 7 });
  const empty = recordSale(edited, { [id]: 7 }, 'Cash', remaining);
  assert.equal(stockStatus(empty.db.products.find(p => p.id === id)!), 'Out of stock');
  for (const p of db.products) {
    const movements = db.movements.filter(m => m.productId === p.id);
    let running = 0;
    for (const m of movements) { running += m.delta; assert.equal(running, m.resultingQuantity); assert.ok(running >= 0); }
    assert.equal(running, p.quantity);
  }
  assert.equal(db.products.filter(p => `${p.name} ${p.sku}`.toLowerCase().includes('test-123')).length, 1);
  assert.deepEqual(filterSales([], 'all'), []);
  assert.equal(summary([]).profit, 0);

  // First launch: empty storage means "no shop yet" — onboarding, never silent demo data.
  const { memory: freshState, adapter: freshAdapter } = memoryStorage();
  const freshRepo = createRepository(freshAdapter);
  assert.equal(await freshRepo.load(), null);
  const shop: Shop = { name: 'Mama Carrefour', contact: '6 00 00 00 00', address: 'Commercial Avenue', currency: 'XAF' };
  const createdEmpty = await freshRepo.createShop(shop, 'empty');
  assert.deepEqual(createdEmpty, createEmpty(shop));
  assert.equal(freshState.saved !== null, true);
  assert.equal((await createRepository(freshAdapter).load())?.shop.name, 'Mama Carrefour');
  const createdDemo = await freshRepo.createShop(shop, 'demo');
  assert.equal(createdDemo.demo, true);
  assert.equal(createdDemo.shop.name, 'Mama Carrefour');
  assert.ok(createdDemo.products.length > 0 && createdDemo.sales.length > 0);
  await freshRepo.reset();
  assert.equal(await createRepository(freshAdapter).load(), null);
  await assert.rejects(freshRepo.transact(current => ({ db: current, result: null })), /not loaded/);

  // Existing user: a stored snapshot opens straight away; failed writes keep the old snapshot.
  const original = JSON.stringify(db);
  const { memory, adapter } = memoryStorage(original);
  const repo = createRepository(adapter);
  const loaded = await repo.load();
  assert.equal(loaded?.products.find(p => p.id === id)?.quantity, 7);
  memory.fail = true;
  await assert.rejects(repo.transact(current => ({ db: { ...current, shop: { ...current.shop, name: 'Failed write' } }, result: null })), /Disk full/);
  assert.equal(memory.saved, original);
  memory.fail = false;
  const commits = await Promise.all([repo.transact(current => ({ db: changeStock(current, id, 1, 'Delivery', '', 7), result: null })), repo.transact(current => ({ db: changeStock(current, id, 1, 'Delivery', '', 8), result: null }))]);
  assert.equal(commits[1].db.products.find(p => p.id === id)?.quantity, 9);
  const reloaded = await createRepository(adapter).load();
  assert.equal(reloaded?.products.find(p => p.id === id)?.quantity, 9);
  await repo.reset();
  assert.equal(await createRepository(adapter).load(), null);
  memory.saved = '{bad json';
  await assert.rejects(createRepository(adapter).load());
  assert.equal(memory.saved, '{bad json');

  // Backup restore: a valid backup replaces the shop; an invalid file is refused and changes nothing.
  const backup = JSON.parse(original);
  await repo.restore(backup);
  assert.equal((await createRepository(adapter).load())?.products.find(p => p.id === id)?.quantity, 7);
  await assert.rejects(repo.restore({ version: 99, junk: true }), /not a valid StockMate backup/);
  assert.equal((await createRepository(adapter).load())?.products.find(p => p.id === id)?.quantity, 7);

  // v1 → v2 migration: an old snapshot (no logins) loads with an empty users array; login rules hold.
  const v1 = JSON.parse(original) as Record<string, unknown>;
  v1.version = 1; delete v1.users;
  const { adapter: migAdapter } = memoryStorage(JSON.stringify(v1));
  const migrated = await createRepository(migAdapter).load();
  assert.equal(migrated?.version, 2);
  assert.deepEqual(migrated?.users, []);
  const stamp = new Date().toISOString();
  const mama = { id: 'u1', username: 'Mama', salt: 's1', passHash: 'h1', createdAt: stamp };
  const withUser = addUser(migrated!, mama);
  assert.throws(() => addUser(withUser, { ...mama, id: 'u2', username: ' mama ' }), /already taken/);
  assert.throws(() => removeUser(withUser, 'u1'), /last login/);
  const twoUsers = addUser(withUser, { ...mama, id: 'u2', username: 'Carrefour' });
  assert.equal(removeUser(twoUsers, 'u1').users.length, 1);
  assert.equal(changePassword(twoUsers, 'u2', 's2', 'h2').users.find(u => u.id === 'u2')?.passHash, 'h2');
  // Recovery codes: stored as salt+hash, replaceable, normalized for typing.
  const recovered = setRecovery(twoUsers, 'u1', 'rs1', 'rh1');
  assert.equal(recovered.users.find(u => u.id === 'u1')?.recoveryHash, 'rh1');
  assert.equal(setRecovery(recovered, 'u1', 'rs2', 'rh2').users.find(u => u.id === 'u1')?.recoveryHash, 'rh2');
  assert.equal(normalizeRecoveryCode(' k7m2-q9xd '), 'K7M2Q9XD');
  // A recovery-code password reset keeps the recovery code valid.
  const afterReset = changePassword(recovered, 'u1', 'ns', 'nh');
  assert.equal(afterReset.users.find(u => u.id === 'u1')?.recoveryHash, 'rh1');
  assert.equal(afterReset.users.find(u => u.id === 'u1')?.passHash, 'nh');
  assert.ok(validateCredentials('A', 'password') && validateCredentials('Mama', '123') && !validateCredentials('Mama', 'password'));
  const committed = await repo.transact(current => ({ db: addUser(current, mama), result: null }));
  assert.equal(committed.db.users.length, 1);

  // Delete: products on receipts are protected; unsold products delete with their movements.
  assert.throws(() => deleteProduct(committed.db, id), /past receipts/);
  const extra = saveProduct(committed.db, { name: 'Test delete', category: 'Misc', price: 100, quantity: 3, threshold: 1, cost: null, sku: '', imageUri: undefined });
  assert.equal(deleteProduct(extra.db, extra.id).products.some(p => p.id === extra.id), false);
  assert.equal(deleteProduct(extra.db, extra.id).movements.some(m => m.productId === extra.id), false);

  // Report files: CSV escaping is safe, the workbook round-trips with all three sheets.
  const csv = toCsv([['Product', 'Note'], ['Rice, 1kg', 'said "fresh"'], [5, 'line\nbreak']]);
  assert.equal(csv, '﻿Product,Note\r\n"Rice, 1kg","said ""fresh"""\r\n5,"line\nbreak"');
  assert.equal(salesRows(committed.db.sales)[0]?.join(','), 'Receipt,Date,Product,Quantity,Unit price (XAF),Unit cost (XAF),Line total (XAF),Sale total (XAF),Payment method');
  assert.equal(stockRows(committed.db).length, committed.db.products.length + 1);
  const workbook = buildWorkbook(committed.db, committed.db.sales, 'All time');
  const parsed = XLSX.read(workbook, { type: 'array' });
  assert.deepEqual(parsed.SheetNames, ['Summary', 'Sales', 'Stock']);
  console.log('PASS: add → receive → damage → return → correct → sell → receipt; duplicate/invalid inputs; stock limits; integer totals; cost snapshots; filters; movement consistency; first-launch onboarding (empty/demo); reset; serialized persistence; failed-write safety; reload; corrupt-data protection; backup restore; v1→v2 migration; login rules; recovery codes; product delete protection; CSV/Excel report files.');
}
check().catch(error => { console.error(error); process.exitCode = 1; });
