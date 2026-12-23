import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Shop } from '../types/models';
import type { StartMode } from '../services/storage';
import { useColors } from '../theme/ThemeProvider';
import { validateCredentials } from '../services/users';
import { generateRecoveryCode } from '../services/auth';
import { BrandMark, ErrorMessage, Field, Icon, IconBadge, Info, StockMateButton, type IconName } from '../components/stockmate/ui';
import { useMarket } from '../components/stockmate/bento';
import { Reveal, Tap } from '../components/stockmate/motion';

type Step = 'welcome' | 'shop' | 'security' | 'start';
const steps: Step[] = ['welcome', 'shop', 'security', 'start'];

const highlights: { icon: IconName; title: string; message: string }[] = [
  { icon: 'smartphone', title: 'Works fully offline', message: 'No internet needed — with an optional login lock.' },
  { icon: 'package', title: 'Stock that counts itself', message: 'Sales, deliveries and corrections update your shelves.' },
  { icon: 'receipt-text', title: 'Receipts in a few taps', message: 'Record a sale and share the receipt.' },
];

function Progress({ step }: { step: Step }) {
  const colors = useColors();
  const active = steps.indexOf(step);
  return <View accessible={false} style={{ flexDirection: 'row', gap: 6 }}>{steps.map((s, i) => <View key={s} style={{ height: 5, width: i === active ? 26 : 12, borderRadius: 4, backgroundColor: i <= active ? colors.text : colors.border }} />)}</View>;
}

/** First-launch setup. Shown only when no shop exists on this device; returning users never see it. */
export function Onboarding({ onComplete }: { onComplete: (shop: Shop, mode: StartMode, credentials?: { username: string; password: string; recoveryCode?: string }) => Promise<void> }) {
  const colors = useColors();
  const market = useMarket();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [mode, setMode] = useState<StartMode>('empty');
  const [agreed, setAgreed] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [nameError, setNameError] = useState('');
  const [secError, setSecError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function continueFromShop() {
    if (!name.trim()) { setNameError('Enter a shop name.'); return; }
    setNameError(''); setStep('security');
  }
  // The recovery code exists the moment the security step opens, ready to be
  // written down; it is stored (hashed) only if the owner creates a login.
  useEffect(() => {
    if (step === 'security' && !recoveryCode) generateRecoveryCode().then(setRecoveryCode).catch(() => undefined);
  }, [step, recoveryCode]);
  // Optional login lock: both fields blank = skip; one filled = complete both.
  function continueFromSecurity() {
    if (!username.trim() && !password) { setSecError(''); setStep('start'); return; }
    const invalid = validateCredentials(username, password);
    if (invalid) { setSecError(invalid); return; }
    setSecError(''); setStep('start');
  }
  async function finish() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      await onComplete({ name: name.trim(), contact: contact.trim(), address: address.trim(), currency: 'XAF' }, mode, username.trim() ? { username, password, recoveryCode: recoveryCode || undefined } : undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create your shop. Please try again.');
      setBusy(false);
    }
  }
  const modes: { value: StartMode; icon: IconName; title: string; message: string }[] = [
    { value: 'empty', icon: 'package-open', title: 'Start with an empty shop', message: 'Add your own products and make your first sale.' },
    { value: 'demo', icon: 'sparkles', title: 'Explore demo data first', message: 'Sample products, sales and receipts, labeled as demo.' },
  ];

  const footer = step === 'welcome'
    ? <StockMateButton icon="arrow-right" onPress={() => setStep('shop')}>Set up your shop</StockMateButton>
    : step === 'shop'
      ? <><StockMateButton onPress={continueFromShop}>Continue</StockMateButton><StockMateButton mode="text" onPress={() => setStep('welcome')}>Back</StockMateButton></>
      : step === 'security'
        ? <><StockMateButton onPress={continueFromSecurity}>{username.trim() || password ? 'Continue' : 'Skip for now'}</StockMateButton><StockMateButton mode="text" onPress={() => setStep('shop')}>Back</StockMateButton></>
        : <><ErrorMessage message={error} /><StockMateButton disabled={!agreed} onPress={() => void finish()} loading={busy}>Open my shop</StockMateButton><StockMateButton mode="text" disabled={busy} onPress={() => setStep('security')}>Back</StockMateButton></>;

  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, width: '100%', maxWidth: 480, alignSelf: 'center', paddingBottom: 32 }}>
        <Reveal style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 }}>
          <BrandMark size={44} /><Progress step={step} />
        </Reveal>

        {step === 'welcome' && <>
          <Reveal index={1} style={{ gap: 10, paddingTop: 12 }}>
            <Text accessibilityRole="header" style={market.title}>Welcome to StockMate</Text>
            <Text style={market.small}>Your whole shop — stock, sales and receipts — kept safely on this phone, in XAF.</Text>
          </Reveal>
          {highlights.map((h, i) => <Reveal key={h.title} index={i + 2}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: 18 }}>
              <IconBadge name={h.icon} size={42} />
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}><Text style={market.heading}>{h.title}</Text><Text style={market.small}>{h.message}</Text></View>
            </View>
          </Reveal>)}
        </>}

        {step === 'shop' && <>
          <Reveal index={1} style={{ gap: 6, paddingTop: 12 }}>
            <Text accessibilityRole="header" style={market.title}>Your shop</Text>
            <Text style={market.small}>Shown on receipts. You can change them later.</Text>
          </Reveal>
          <Reveal index={2} style={{ gap: 16 }}>
            <Field label="Shop name" value={name} onChangeText={v => { setName(v); setNameError(''); }} error={nameError} placeholder="Stockmate" />
            <Field label="Contact details" optional value={contact} onChangeText={setContact} placeholder="Phone or email" />
            <Field label="Shop address" optional value={address} onChangeText={setAddress} placeholder="Street and town" multiline />
            <Info>Currency: XAF · whole francs.</Info>
          </Reveal>
        </>}

        {step === 'security' && <>
          <Reveal index={1} style={{ gap: 6, paddingTop: 12 }}>
            <Text accessibilityRole="header" style={market.title}>Lock your shop?</Text>
            <Text style={market.small}>Optional. With a login, StockMate asks for it each time the app opens.</Text>
          </Reveal>
          <Reveal index={2} style={{ gap: 16 }}>
            <Field label="Username" value={username} onChangeText={v => { setUsername(v); setSecError(''); }} placeholder="e.g. Mama" />
            <Field label="Password" secret value={password} onChangeText={v => { setPassword(v); setSecError(''); }} placeholder="At least 4 characters" />
            <ErrorMessage message={secError} />
            {!!(username.trim() && password && recoveryCode) && <View style={{ backgroundColor: colors.soft, borderRadius: 18, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.border }}>
              <Text style={market.heading}>Recovery code</Text>
              <Text selectable accessibilityLabel={`Recovery code ${recoveryCode}`} style={[market.title, { fontSize: 24, letterSpacing: 2 }]}>{recoveryCode}</Text>
              <Text style={market.small}>Write it down and keep it safe. It resets a forgotten password without losing the shop — and it is only shown here.</Text>
            </View>}
            <Info>Add more logins later under More → Users &amp; login.</Info>
          </Reveal>
        </>}

        {step === 'start' && <>
          <Reveal index={1} style={{ gap: 6, paddingTop: 12 }}>
            <Text accessibilityRole="header" style={market.title}>Start your way</Text>
            <Text style={market.small}>How do you want to open {name.trim() || 'your shop'} for the first time?</Text>
          </Reveal>
          <Reveal index={2} style={{ gap: 12 }}>
            {modes.map(option => {
              const active = mode === option.value;
              return <Tap key={option.value} accessibilityRole="radio" accessibilityLabel={`${option.title}. ${option.message}`} accessibilityState={{ selected: active }} onPress={() => setMode(option.value)} scaleTo={0.98}
                style={{ borderRadius: 24, borderWidth: 2, borderColor: active ? colors.text : colors.border, backgroundColor: active ? colors.soft : colors.surface, padding: 18, gap: 10 }}>
                <View style={market.row}>
                  <IconBadge name={option.icon} size={42} bg={active ? colors.surface : colors.soft} />
                  <Text style={[market.heading, { flex: 1, minWidth: 0 }]}>{option.title}</Text>
                  <View accessible={false} style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: active ? colors.text : colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.text : 'transparent' }}>{active && <Icon name="check" size={14} color={colors.background} />}</View>
                </View>
                <Text style={market.small}>{option.message}</Text>
              </Tap>;
            })}
            {/* Required privacy acknowledgment before the shop is created. */}
            <Tap accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} accessibilityLabel="I understand that my data stays on this device and there is no cloud backup" onPress={() => setAgreed(a => !a)} scaleTo={0.98}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 4, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: agreed ? colors.text : colors.border, backgroundColor: colors.surface }}>
              <View accessible={false} style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: agreed ? colors.text : colors.muted, backgroundColor: agreed ? colors.text : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                {agreed && <Icon name="check" size={15} color={colors.background} />}
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text style={market.heading}>My data stays on this device</Text>
                <Text style={market.small}>StockMate works fully offline: no internet, no cloud backup, nothing leaves your phone. Deleting the app erases your shop.</Text>
              </View>
            </Tap>
          </Reveal>
        </>}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: Math.max(14, insets.bottom), gap: 10, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', gap: 10 }}>{footer}</View>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
