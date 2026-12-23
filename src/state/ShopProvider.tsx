import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';
import { View } from 'react-native';
import type { Cart, Database, InventoryFilter, PaymentMethod, Shop, ShopUser } from '../types/models';
import { repository, type StartMode } from '../services/storage';
import { syncLowStockAlert } from '../services/alerts';
import { addUser, changePassword } from '../services/users';
import { makeUser } from '../services/auth';
import { useColors } from '../theme/ThemeProvider';
import { Onboarding } from '../screens/Onboarding';
import { Login } from '../screens/Login';

type ShopContext = { db: Database; user: ShopUser | null; lockShop: () => void; cart: Cart; setCart: React.Dispatch<React.SetStateAction<Cart>>; payment: PaymentMethod; setPayment: (p: PaymentMethod) => void; search: string; setSearch: (s: string) => void; filter: InventoryFilter; setFilter: (f: InventoryFilter) => void; notice: string; notify: (message: string) => void; scannedCode: string; setScannedCode: (code: string) => void; transact: <T>(change: (db: Database) => { db: Database; result: T }) => Promise<T>; resetShop: () => Promise<void>; restoreShop: (backup: unknown) => Promise<void>; refresh: () => Promise<void> };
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
  // Last barcode scanned in 'sku' mode; the product form consumes and clears it.
  const [scannedCode, setScannedCode] = useState('');
  // Unlocked session: memory-only, cleared on every cold start, restore and reset.
  const [user, setUser] = useState<ShopUser | null>(null);
  const load = useCallback(() => { setError(''); repository.load().then(loaded => { setUser(null); setDb(loaded); if (loaded) syncLowStockAlert(loaded).catch(() => undefined); }).catch(e => setError(e instanceof Error ? e.message : 'Unable to open local shop data.')); }, []);
  useEffect(load, [load]);
  async function transact<T>(change: (db: Database) => { db: Database; result: T }) {
    const committed = await repository.transact(change);
    setDb(committed.db);
    syncLowStockAlert(committed.db).catch(() => undefined);
    return committed.result;
  }
  async function completeSetup(shop: Shop, mode: StartMode, credentials?: { username: string; password: string; recoveryCode?: string }) {
    let created = await repository.createShop(shop, mode);
    if (credentials) {
      // First-launch login: the owner finishes setup already unlocked.
      const account = await makeUser(credentials.username, credentials.password, credentials.recoveryCode);
      const committed = await repository.transact(db => ({ db: addUser(db, account), result: account }));
      created = committed.db;
      setUser(committed.result);
    }
    setDb(created);
  }
  // Recovery-code password reset from the login gate (pre-session, so no context transact).
  async function resetPassword(userId: string, salt: string, passHash: string) {
    const committed = await repository.transact(db => ({ db: changePassword(db, userId, salt, passHash), result: null }));
    setDb(committed.db);
  }
  async function resetShop() {
    await repository.reset();
    setCart({}); setPayment('Cash'); setSearch(''); setFilter('all');
    setUser(null);
    setDb(null);
  }
  // Restore a backup file over the current shop. The repository validates the
  // snapshot before anything is written; an invalid file throws and changes nothing.
  async function restoreShop(backup: unknown) {
    const restored = await repository.restore(backup);
    setCart({}); setSearch(''); setFilter('all');
    setUser(null);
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
  // Shops with logins stay locked until a user unlocks them this session.
  if (db.users.length > 0 && !user) return <Login db={db} onUnlock={setUser} onReset={resetShop} onPasswordReset={resetPassword} />;
  return <Context.Provider value={{ db, user, lockShop: () => setUser(null), cart, setCart, payment, setPayment, search, setSearch, filter, setFilter, notice, notify, scannedCode, setScannedCode, transact, resetShop, restoreShop, refresh }}>{children}</Context.Provider>;
}
export function useShop() { const value = useContext(Context); if (!value) throw new Error('StockMate provider is missing.'); return value; }
