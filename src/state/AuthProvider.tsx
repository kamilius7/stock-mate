import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';
import { View } from 'react-native';
import type { AuthAccount, AuthSnapshot, SignUpInput } from '../types/models';
import { authRepository } from '../services/authStorage';
import { logIn as logInChange, logOut as logOutChange, signUp as signUpChange } from '../services/auth';
import { colors } from '../theme/stockmateTheme';

type AuthContext = { auth: AuthSnapshot; account: AuthAccount | null; signUp: (input: SignUpInput) => Promise<AuthAccount>; logIn: (email: string, password: string) => Promise<AuthAccount>; logOut: () => Promise<void> };
const Context = createContext<AuthContext | null>(null);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthSnapshot | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { setError(''); authRepository.load().then(setAuth).catch(e => setError(e instanceof Error ? e.message : 'Unable to open local accounts.')); }, []);
  useEffect(load, [load]);
  async function transact<T>(change: (auth: AuthSnapshot) => { auth: AuthSnapshot; result: T }) {
    const committed = await authRepository.transact(change);
    setAuth(committed.auth);
    return committed.result;
  }
  if (!auth) return <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 24, gap: 20 }}>
    {error ? <><Text variant="titleLarge">We couldn’t open your accounts</Text><Text accessibilityRole="alert">{error}</Text><Text onPress={load} accessibilityRole="button" style={{ padding: 16, color: colors.primary }}>Try again</Text><Text>Your saved data has not been reset.</Text></> : <><ActivityIndicator color={colors.primary} /><Text style={{ textAlign: 'center' }}>Opening StockMate…</Text></>}
  </View>;
  const account = auth.accounts.find(a => a.email === auth.sessionEmail) ?? null;
  return <Context.Provider value={{
    auth, account,
    signUp: input => transact(current => { const { auth: next, account: created } = signUpChange(current, input); return { auth: next, result: created }; }),
    logIn: (email, password) => transact(current => { const { auth: next, account: found } = logInChange(current, email, password); return { auth: next, result: found }; }),
    logOut: () => transact(current => ({ auth: logOutChange(current), result: undefined })),
  }}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('StockMate auth provider is missing.'); return value; }
