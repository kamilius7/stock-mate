import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Database, ShopUser } from '../types/models';
import { makeUser, verifyRecoveryCode, verifyUser } from '../services/auth';
import { cleanUsername, validateCredentials } from '../services/users';
import { BrandMark, ConfirmDialog, ErrorMessage, Field, Info, StockMateButton } from '../components/stockmate/ui';
import { useColors } from '../theme/ThemeProvider';
import { useMarket } from '../components/stockmate/bento';
import { Reveal } from '../components/stockmate/motion';

/**
 * Login gate. Shown when the shop has logins and nobody is unlocked yet.
 * The session is memory-only: closing the app locks it again.
 * Forgotten password → recovery code (written down at account creation) sets a
 * new password without touching shop data; without a code, a confirmed full
 * reset is the only way back.
 */
export function Login({ db, onUnlock, onReset, onPasswordReset }: { db: Database; onUnlock: (user: ShopUser) => void; onReset: () => Promise<void>; onPasswordReset: (userId: string, salt: string, passHash: string) => Promise<void> }) {
  const colors = useColors();
  const market = useMarket();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'login' | 'recover'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [rUsername, setRUsername] = useState('');
  const [rCode, setRCode] = useState('');
  const [rPassword, setRPassword] = useState('');
  const [rError, setRError] = useState('');
  const [rDone, setRDone] = useState('');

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
  async function recover() {
    if (busy) return;
    setBusy(true); setRError(''); setRDone('');
    try {
      const target = db.users.find(u => u.username.toLowerCase() === cleanUsername(rUsername).toLowerCase());
      const ok = target ? await verifyRecoveryCode(target, rCode) : false;
      if (!target || !ok) {
        setRError(target && !target.recoveryHash ? 'This login has no recovery code. Another login can reset your password, or you can reset the shop.' : 'Wrong username or recovery code.');
        return;
      }
      const invalid = validateCredentials(target.username, rPassword);
      if (invalid) { setRError(invalid); return; }
      const fresh = await makeUser(target.username, rPassword); // new salt + hash; the recovery code stays valid
      await onPasswordReset(target.id, fresh.salt, fresh.passHash);
      setMode('login'); setUsername(target.username); setPassword(''); setRUsername(''); setRCode(''); setRPassword('');
      setRDone('Password reset. Log in with your new password.');
    } catch { setRError('Could not reset the password. Please try again.'); }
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
          <Text style={market.small}>{mode === 'login' ? 'This shop is locked. Log in to continue.' : 'Reset a password with its recovery code.'}</Text>
        </Reveal>

        {mode === 'login' ? <>
          {!!rDone && <Info>{rDone}</Info>}
          <Reveal index={1} style={{ gap: 16 }}>
            <Field label="Username" value={username} onChangeText={v => { setUsername(v); setError(''); }} placeholder="Your username" />
            <Field label="Password" secret value={password} onChangeText={v => { setPassword(v); setError(''); }} placeholder="Your password" />
            <ErrorMessage message={error} />
          </Reveal>
          <Reveal index={2} style={{ gap: 10, paddingBottom: Math.max(14, insets.bottom) }}>
            <StockMateButton icon="key-round" onPress={() => void unlock()} loading={busy} disabled={!username.trim() || !password}>Unlock shop</StockMateButton>
            <StockMateButton mode="text" disabled={busy} onPress={() => { setMode('recover'); setRDone(''); setError(''); }}>Forgot your password?</StockMateButton>
          </Reveal>
        </> : <>
          <Reveal index={1} style={{ gap: 16 }}>
            <Field label="Username" value={rUsername} onChangeText={v => { setRUsername(v); setRError(''); }} placeholder="The login's username" />
            <Field label="Recovery code" value={rCode} onChangeText={v => { setRCode(v); setRError(''); }} placeholder="For example, K7M2-Q9XD" />
            <Field label="New password" secret value={rPassword} onChangeText={v => { setRPassword(v); setRError(''); }} placeholder="At least 4 characters" />
            <ErrorMessage message={rError} />
            <Info>The recovery code was shown once when the login was created. Shop data is not touched.</Info>
          </Reveal>
          <Reveal index={2} style={{ gap: 10, paddingBottom: Math.max(14, insets.bottom) }}>
            <StockMateButton icon="key-round" onPress={() => void recover()} loading={busy} disabled={!rUsername.trim() || !rCode.trim() || !rPassword}>Reset password</StockMateButton>
            <StockMateButton mode="text" disabled={busy} onPress={() => setMode('login')}>Back to login</StockMateButton>
            <StockMateButton mode="text" disabled={busy} onPress={() => setConfirmReset(true)}>No code? Erase the shop</StockMateButton>
          </Reveal>
        </>}
      </ScrollView>
      <ConfirmDialog visible={confirmReset} title="Reset shop data?" onCancel={() => setConfirmReset(false)} onConfirm={() => void reset()} busy={resetting} confirmLabel="Erase everything">
        <Text variant="bodyLarge">Without the password or a recovery code there is no way back in — StockMate keeps no cloud copy. Resetting <Text style={{ fontWeight: '700' }}>erases the whole shop</Text> on this device, then restarts first-launch setup.</Text>
      </ConfirmDialog>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
