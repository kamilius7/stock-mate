import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';
import { View } from 'react-native';
import type { Cart, Database, InventoryFilter, PaymentMethod, Shop } from '../types/models';
import { repository, type StartMode } from '../services/storage';
import { syncLowStockAlert } from '../services/alerts';
import { useColors } from '../theme/ThemeProvider';
import { Onboarding } from '../screens/Onboarding';

type ShopContext = { db: Database; cart: Cart; setCart: React.Dispatch<React.SetStateAction<Cart>>; payment: PaymentMethod; setPayment: (p: PaymentMethod) => void; search: string; setSearch: (s: string) => void; filter: InventoryFilter; setFilter: (f: InventoryFilter) => void; notice: string; notify: (message: string) => void; transact: <T>(change: (db: Database) => { db: Database; result: T }) => Promise<T>; resetShop: () => Promise<void>; restoreShop: (backup: unknown) => Promise<void>; refresh: () => Promise<void> };
const Context = createContext<ShopContext | null>(null);

// `db` has three states: undefined = still opening storage, null = no shop on this device yet
// (first launch → onboarding), a Database = an existing shop (returning user → straight in).
export function ShopProvider({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  const [db, setDb] = useState<Database | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [cart, setCart] = useState<Cart>({});
  const [payment, setPayment] = useState<PaymentMethod>('Cash');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [notice, notify] = useState('');
  const load = useCallback(() => { setError(''); repository.load().then(loaded => { setDb(loaded); if (loaded) syncLowStockAlert(loaded).catch(() => undefined); }).catch(e => setError(e instanceof Error ? e.message : 'Unable to open local shop data.')); }, []);
  useEffect(load, [load]);
  async function transact<T>(change: (db: Database) => { db: Database; result: T }) {
    const committed = await repository.transact(change);
    setDb(committed.db);
    syncLowStockAlert(committed.db).catch(() => undefined);
    return committed.result;
  }
  async function completeSetup(shop: Shop, mode: StartMode) {
    const created = await repository.createShop(shop, mode);
    setDb(created);
  }
  async function resetShop() {
    await repository.reset();
    setCart({}); setPayment('Cash'); setSearch(''); setFilter('all');
    setDb(null);
  }
  // Restore a backup file over the current shop. The repository validates the
  // snapshot before anything is written; an invalid file throws and changes nothing.
  async function restoreShop(backup: unknown) {
    const restored = await repository.restore(backup);
    setCart({}); setSearch(''); setFilter('all');
    setDb(restored);
    syncLowStockAlert(restored).catch(() => undefined);
  }
  // Pull-to-refresh: re-read the saved snapshot from storage. A corrupted save
  // surfaces as a notice and keeps the working in-memory snapshot.
  const refresh = useCallback(async () => {
    try { setDb(await repository.load()); }
    catch (e) { notify(e instanceof Error ? e.message : 'Unable to refresh local shop data.'); }
  }, []);
  if (db === undefined) return <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 24, gap: 20 }}>
    {error ? <><Text variant="titleLarge">We couldn’t open your shop</Text><Text accessibilityRole="alert">{error}</Text><Text onPress={load} accessibilityRole="button" style={{ padding: 16, color: colors.text }}>Try again</Text><Text>Your saved data has not been reset.</Text></> : <><ActivityIndicator color={colors.text} /><Text style={{ textAlign: 'center' }}>Opening StockMate…</Text></>}
  </View>;
  if (db === null) return <Onboarding onComplete={completeSetup} />;
  return <Context.Provider value={{ db, cart, setCart, payment, setPayment, search, setSearch, filter, setFilter, notice, notify, transact, resetShop, restoreShop, refresh }}>{children}</Context.Provider>;
}
export function useShop() { const value = useContext(Context); if (!value) throw new Error('StockMate provider is missing.'); return value; }
