import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../state/AuthProvider';
import { useShop } from '../state/ShopProvider';
import { ErrorMessage } from '../components/stockmate/ui';
import { AuthField, AuthInfoDialog, AuthPrimaryButton, AuthScaffold, AuthSwitchLine, GoogleButton, OrDivider, PasswordField, TermsNote, privacyBody, termsBody } from '../components/stockmate/AuthTemplate';

export default function SignUp() {
  const { signUp } = useAuth();
  const { notify } = useShop();
  const [firstName, setFirstName] = useState(''); const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'privacy' | 'terms' | null>(null);
  const submitting = useRef(false);
  async function submit() {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    try {
      const account = await signUp({ firstName, lastName, email, password });
      notify(`Welcome to StockMate, ${account.firstName}. Your account is saved on this device.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to create the account.'); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <AuthScaffold title="Create an account" subtitle="One account for this shop, saved on this device.">
    <GoogleButton onPress={() => notify('Google sign-in is not available in this on-device version. Use your email instead.')} />
    <OrDivider />
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <View style={{ flex: 1, minWidth: 0 }}><AuthField label="First name" placeholder="First Name" value={firstName} onChangeText={v => { setFirstName(v); setError(''); }} capitalize="words" autoComplete="given-name" /></View>
      <View style={{ flex: 1, minWidth: 0 }}><AuthField label="Last name" placeholder="Last Name" value={lastName} onChangeText={v => { setLastName(v); setError(''); }} capitalize="words" autoComplete="family-name" /></View>
    </View>
    <AuthField label="Email" placeholder="Email" value={email} onChangeText={v => { setEmail(v); setError(''); }} email autoComplete="email" />
    <PasswordField value={password} onChangeText={v => { setPassword(v); setError(''); }} visible={visible} onToggle={() => setVisible(v => !v)} autoComplete="new-password" />
    <ErrorMessage message={error} />
    <AuthPrimaryButton label="Create account" onPress={() => void submit()} loading={busy} />
    <TermsNote onPrivacy={() => setDialog('privacy')} onTerms={() => setDialog('terms')} />
    <AuthSwitchLine text="Have an account?" action="Log in here" onPress={() => router.navigate('/login')} />
    <AuthInfoDialog visible={dialog === 'privacy'} title="Privacy Policy" body={privacyBody} onClose={() => setDialog(null)} />
    <AuthInfoDialog visible={dialog === 'terms'} title="Terms of Service" body={termsBody} onClose={() => setDialog(null)} />
  </AuthScaffold>;
}
