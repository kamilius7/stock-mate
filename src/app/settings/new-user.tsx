import React, { useRef, useState } from 'react';
import { Text } from 'react-native-paper';
import { Dialog, Portal } from 'react-native-paper';
import { router } from 'expo-router';
import { useShop } from '../../state/ShopProvider';
import { ErrorMessage, StockMateButton } from '../../components/stockmate/ui';
import { AuthField, AuthInfoDialog, AuthNote, AuthPrimaryButton, AuthScaffold, AuthSwitchLine, PasswordField, privacyBody, termsBody } from '../../components/stockmate/AuthTemplate';
import { addUser, validateCredentials } from '../../services/users';
import { generateRecoveryCode, makeUser } from '../../services/auth';
import { useColors } from '../../theme/ThemeProvider';

/**
 * Sign-up, on-device style: creates another login for this shop. The recovery
 * code is generated with the account and shown exactly once. No email, no
 * server — the account lives inside the shop snapshot on this device.
 */
export default function NewUser() {
  const { transact, notify } = useShop();
  const colors = useColors();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'privacy' | 'terms' | null>(null);
  const [shownCode, setShownCode] = useState<{ username: string; code: string } | null>(null);
  const submitting = useRef(false);

  async function submit() {
    if (submitting.current) return;
    const invalid = validateCredentials(username, password);
    if (invalid) { setError(invalid); return; }
    submitting.current = true; setBusy(true); setError('');
    try {
      const code = await generateRecoveryCode();
      const account = await makeUser(username, password, code);
      await transact(db => ({ db: addUser(db, account), result: null }));
      setShownCode({ username: account.username, code });
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create the login.'); }
    finally { submitting.current = false; setBusy(false); }
  }

  return <>
    <AuthScaffold title="Create a login" subtitle="Another key to this shop, saved on this device.">
      <AuthField label="Username" placeholder="Username" value={username} onChangeText={v => { setUsername(v); setError(''); }} autoComplete="username" />
      <PasswordField label="Password" value={password} onChangeText={v => { setPassword(v); setError(''); }} visible={visible} onToggle={() => setVisible(v => !v)} autoComplete="new-password" />
      <ErrorMessage message={error} />
      <AuthPrimaryButton label="Create login" onPress={() => void submit()} loading={busy} />
      <AuthNote>Creating a login means you agree to the <Text accessibilityRole="link" onPress={() => setDialog('privacy')} style={{ textDecorationLine: 'underline' }}>Privacy Policy</Text> and <Text accessibilityRole="link" onPress={() => setDialog('terms')} style={{ textDecorationLine: 'underline' }}>Terms of Service</Text>.</AuthNote>
      <AuthSwitchLine text="Manage existing logins?" action="Users & login" onPress={() => router.back()} />
    </AuthScaffold>

    {/* A recovery code is shown exactly once — the app stores only its hash. */}
    <Portal><Dialog visible={shownCode !== null} onDismiss={() => { setShownCode(null); router.back(); }} style={{ backgroundColor: colors.raised, borderRadius: 28, maxWidth: 480, width: '90%', alignSelf: 'center' }}>
      <Dialog.Title>Recovery code for {shownCode?.username}</Dialog.Title>
      <Dialog.Content style={{ gap: 12 }}>
        <Text selectable variant="headlineMedium" style={{ letterSpacing: 2, textAlign: 'center' }}>{shownCode?.code}</Text>
        <Text variant="bodyMedium" style={{ color: colors.muted }}>Write it down and keep it safe — it is only shown now. It resets a forgotten password without losing the shop.</Text>
      </Dialog.Content>
      <Dialog.Actions><StockMateButton onPress={() => { setShownCode(null); notify(`${shownCode?.username} can now unlock this shop.`); router.back(); }}>I wrote it down</StockMateButton></Dialog.Actions>
    </Dialog></Portal>

    <AuthInfoDialog visible={dialog === 'privacy'} title="Privacy Policy" body={privacyBody} onClose={() => setDialog(null)} />
    <AuthInfoDialog visible={dialog === 'terms'} title="Terms of Service" body={termsBody} onClose={() => setDialog(null)} />
  </>;
}
