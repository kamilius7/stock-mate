import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Database, ShopUser } from '../types/models';
import { verifyUser } from '../services/auth';
import { BrandMark, ConfirmDialog, ErrorMessage, Field, StockMateButton } from '../components/stockmate/ui';
import { useColors } from '../theme/ThemeProvider';
import { useMarket } from '../components/stockmate/bento';
import { Reveal } from '../components/stockmate/motion';

/**
 * Login gate. Shown when the shop has logins and nobody is unlocked yet.
 * The session is memory-only: closing the app locks it again. There is no
 * password recovery — the only way back in without one is a full reset.
 */
export function Login({ db, onUnlock, onReset }: { db: Database; onUnlock: (user: ShopUser) => void; onReset: () => Promise<void> }) {
  const colors = useColors();
  const market = useMarket();
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function unlock() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const user = await verifyUser(db, username, password);
      if (user) onUnlock(user);
      else setError('Wrong username or password.');
    } catch { setError('Could not check that login. Please try again.'); }
    finally { setBusy(false); }
  }
  async function reset() {
    setResetting(true);
    try { await onReset(); }
    finally { setResetting(false); setConfirmReset(false); }
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, width: '100%', maxWidth: 480, alignSelf: 'center', flexGrow: 1, justifyContent: 'center' }}>
        <Reveal style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
          <BrandMark size={56} />
          <Text accessibilityRole="header" style={market.title}>{db.shop.name}</Text>
          <Text style={market.small}>This shop is locked. Log in to continue.</Text>
        </Reveal>
        <Reveal index={1} style={{ gap: 16 }}>
          <Field label="Username" value={username} onChangeText={v => { setUsername(v); setError(''); }} placeholder="Your username" />
          <Field label="Password" secret value={password} onChangeText={v => { setPassword(v); setError(''); }} placeholder="Your password" />
          <ErrorMessage message={error} />
        </Reveal>
        <Reveal index={2} style={{ gap: 10, paddingBottom: Math.max(14, insets.bottom) }}>
          <StockMateButton icon="key-round" onPress={() => void unlock()} loading={busy} disabled={!username.trim() || !password}>Unlock shop</StockMateButton>
          <StockMateButton mode="text" disabled={busy} onPress={() => setConfirmReset(true)}>Forgot your password?</StockMateButton>
        </Reveal>
      </ScrollView>
      <ConfirmDialog visible={confirmReset} title="Reset shop data?" onCancel={() => setConfirmReset(false)} onConfirm={() => void reset()} busy={resetting} confirmLabel="Erase everything">
        <Text variant="bodyLarge">There is no password recovery — StockMate keeps no cloud copy. Resetting <Text style={{ fontWeight: '700' }}>erases the whole shop</Text> on this device, then restarts first-launch setup.</Text>
      </ConfirmDialog>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
