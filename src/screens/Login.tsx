import React, { useRef, useState } from 'react';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuth } from '../state/AuthProvider';
import { useShop } from '../state/ShopProvider';
import { ErrorMessage } from '../components/stockmate/ui';
import { AuthField, AuthPrimaryButton, AuthScaffold, AuthSwitchLine, GoogleButton, OrDivider, PasswordField, auth } from '../components/stockmate/AuthTemplate';

export default function Login() {
  const { auth: snapshot, logIn } = useAuth();
  const { notify } = useShop();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  async function submit() {
    if (submitting.current) return;
    if (!email.trim()) { setError('Enter your email address.'); return; }
    if (!password) { setError('Enter your password.'); return; }
    submitting.current = true; setBusy(true); setError('');
    try {
      const account = await logIn(email, password);
      notify(`Welcome back, ${account.firstName}.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to log in.'); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <AuthScaffold title="Welcome back" subtitle="Log in to open your shop on this device.">
    <GoogleButton onPress={() => notify('Google sign-in is not available in this on-device version. Use your email instead.')} />
    <OrDivider />
    <AuthField label="Email" placeholder="Email" value={email} onChangeText={v => { setEmail(v); setError(''); }} email autoComplete="email" />
    <PasswordField value={password} onChangeText={v => { setPassword(v); setError(''); }} visible={visible} onToggle={() => setVisible(v => !v)} autoComplete="current-password" />
    <ErrorMessage message={error} />
    <AuthPrimaryButton label="Log in" onPress={() => void submit()} loading={busy} />
    <Text style={auth.terms}>{snapshot.accounts.length ? 'Your account and shop data stay on this device.' : 'No account on this device yet? Create one to get started.'}</Text>
    <AuthSwitchLine text="New to StockMate?" action="Create an account" onPress={() => router.navigate('/signup')} />
  </AuthScaffold>;
}
