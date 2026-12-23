import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import type { Database, ShopUser } from '../types/models';
import { makeUser, verifyRecoveryCode, verifyUser } from '../services/auth';
import { cleanUsername, validateCredentials } from '../services/users';
import { ConfirmDialog, ErrorMessage, StockMateButton } from '../components/stockmate/ui';
import { AuthField, AuthNote, AuthPrimaryButton, AuthScaffold, AuthSwitchLine, PasswordField } from '../components/stockmate/AuthTemplate';

/**
 * Login gate. Shown when the shop has logins and nobody is unlocked yet.
 * The session is memory-only: closing the app locks it again.
 * Forgotten password → recovery code (written down at account creation) sets a
 * new password without touching shop data; without a code, a confirmed full
 * reset is the only way back.
 */
export function Login({ db, onUnlock, onReset, onPasswordReset }: { db: Database; onUnlock: (user: ShopUser) => void; onReset: () => Promise<void>; onPasswordReset: (userId: string, salt: string, passHash: string) => Promise<void> }) {
  const [mode, setMode] = useState<'login' | 'recover'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [rUsername, setRUsername] = useState('');
  const [rCode, setRCode] = useState('');
  const [rPassword, setRPassword] = useState('');
  const [rVisible, setRVisible] = useState(false);
  const [rError, setRError] = useState('');
  const [rDone, setRDone] = useState('');

  async function unlock() {
    if (busy) return;
    if (!username.trim()) { setError('Enter your username.'); return; }
    if (!password) { setError('Enter your password.'); return; }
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

  return <>
    {mode === 'login' ? (
      <AuthScaffold title="Welcome back" subtitle={`Log in to open ${db.shop.name} on this device.`}>
        <AuthField label="Username" placeholder="Username" value={username} onChangeText={v => { setUsername(v); setError(''); }} autoComplete="username" />
        <PasswordField value={password} onChangeText={v => { setPassword(v); setError(''); }} visible={visible} onToggle={() => setVisible(v => !v)} autoComplete="current-password" />
        <ErrorMessage message={error} />
        {!!rDone && <AuthNote>{rDone}</AuthNote>}
        <AuthPrimaryButton label="Unlock shop" onPress={() => void unlock()} loading={busy} />
        <AuthSwitchLine text="Forgot your password?" action="Use a recovery code" onPress={() => { setMode('recover'); setRError(''); setRDone(''); setError(''); }} />
        <AuthNote>Logins and shop data stay on this device.</AuthNote>
      </AuthScaffold>
    ) : (
      <AuthScaffold title="Reset password" subtitle="A recovery code sets a new password — the shop is not touched.">
        <AuthField label="Username" placeholder="Username" value={rUsername} onChangeText={v => { setRUsername(v); setRError(''); }} autoComplete="username" />
        <AuthField label="Recovery code" placeholder="For example, K7M2-Q9XD" value={rCode} onChangeText={v => { setRCode(v); setRError(''); }} />
        <PasswordField label="New password" value={rPassword} onChangeText={v => { setRPassword(v); setRError(''); }} visible={rVisible} onToggle={() => setRVisible(v => !v)} autoComplete="new-password" />
        <ErrorMessage message={rError} />
        <AuthPrimaryButton label="Reset password" onPress={() => void recover()} loading={busy} disabled={!rUsername.trim() || !rCode.trim() || !rPassword} />
        <AuthSwitchLine text="Remembered it?" action="Back to login" onPress={() => setMode('login')} />
        <View style={{ alignItems: 'center' }}>
          <StockMateButton mode="text" disabled={busy} onPress={() => setConfirmReset(true)}>No code? Erase the shop</StockMateButton>
        </View>
      </AuthScaffold>
    )}
    <ConfirmDialog visible={confirmReset} title="Reset shop data?" onCancel={() => setConfirmReset(false)} onConfirm={() => void reset()} busy={resetting} confirmLabel="Erase everything">
      <Text variant="bodyLarge">Without the password or a recovery code there is no way back in — StockMate keeps no cloud copy. Resetting <Text style={{ fontWeight: '700' }}>erases the whole shop</Text> on this device, then restarts first-launch setup.</Text>
    </ConfirmDialog>
  </>;
}
