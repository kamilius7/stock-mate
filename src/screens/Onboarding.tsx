import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Shop } from '../types/models';
import type { StartMode } from '../services/storage';
import { useColors } from '../theme/ThemeProvider';
import { authPalette } from '../theme/stockmateTheme';
import { validateCredentials } from '../services/users';
import { generateRecoveryCode } from '../services/auth';
import { BrandMark, ErrorMessage, Field, Icon, IconBadge, Info, StockMateButton, type IconName } from '../components/stockmate/ui';
import { useMarket } from '../components/stockmate/bento';
import { Reveal, Tap } from '../components/stockmate/motion';

type Step = 'welcome' | 'shop' | 'security' | 'start';
const steps: Step[] = ['welcome', 'shop', 'security', 'start'];

type IntroPage = { key: string; icon?: IconName; brand?: boolean; title: string; message: string };
const introPages: IntroPage[] = [
  { key: 'brand', brand: true, title: 'Welcome to StockMate', message: 'Your whole shop — stock, sales and receipts — kept safely on this phone, in XAF.' },
  { key: 'stock', icon: 'package', title: 'Stock that counts itself', message: 'Sales, deliveries and corrections update your shelves. Works fully offline.' },
  { key: 'receipts', icon: 'receipt-text', title: 'Receipts in a few taps', message: 'Record a sale, share the receipt, and download reports.' },
];

/** One page of the first-launch visual tour: an ink brand card first, then feature cards with a large icon. Theme-aware; decorative gold/leaf shapes echo the auth screens. */
function IntroCard({ page, width }: { page: IntroPage; width: number }) {
  const colors = useColors();
  const market = useMarket();
  const dim = colors.text === '#FAFAF9' ? 0.55 : 1; // soften the shapes on dark, same as the auth screens
  if (page.brand) return <View style={{ width, minHeight: 400, borderRadius: 32, backgroundColor: colors.hero, overflow: 'hidden', padding: 28, justifyContent: 'space-between' }}>
    <View pointerEvents="none" accessible={false} style={{ position: 'absolute', left: -70, top: 110, width: 200, height: 200, borderRadius: 100, backgroundColor: authPalette.gold, opacity: 0.8 * dim }} />
    <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -60, bottom: -80, width: 210, height: 210, borderRadius: 105, backgroundColor: authPalette.leaf, opacity: 0.8 * dim }} />
    <View style={{ paddingTop: 8 }}><BrandMark size={72} /></View>
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={[market.title, { color: colors.onHero, fontSize: 34, lineHeight: 42 }]}>{page.title}</Text>
      <Text style={[market.small, { color: colors.heroMuted, fontSize: 15, lineHeight: 22 }]}>{page.message}</Text>
    </View>
  </View>;
  return <View style={{ width, minHeight: 400, borderRadius: 32, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', padding: 28, justifyContent: 'space-between' }}>
    <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -80, top: -80, width: 200, height: 200, borderRadius: 100, backgroundColor: colors.soft }} />
    <View pointerEvents="none" accessible={false} style={{ position: 'absolute', left: -50, bottom: 120, width: 90, height: 90, borderRadius: 45, backgroundColor: authPalette.gold, opacity: 0.35 * dim }} />
    <View style={{ alignItems: 'center', paddingTop: 36 }}>
      <View accessible={false} style={{ width: 148, height: 148, borderRadius: 74, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
        <IconBadge name={page.icon ?? 'package'} size={88} bg={colors.surface} iconSize={44} />
      </View>
    </View>
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={[market.title, { fontSize: 28, lineHeight: 36 }]}>{page.title}</Text>
      <Text style={[market.small, { fontSize: 15, lineHeight: 22 }]}>{page.message}</Text>
    </View>
  </View>;
}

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
  const { width: winWidth } = useWindowDimensions();
  const pageWidth = Math.min(winWidth - 40, 440); // matches the content column (padding 20, maxWidth 480)
  const introRef = useRef<ScrollView>(null);
  const [introPage, setIntroPage] = useState(0);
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

        {step === 'welcome' && <Reveal index={1} style={{ gap: 16, paddingTop: 12 }}>
          <ScrollView ref={introRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e => setIntroPage(Math.round(e.nativeEvent.contentOffset.x / pageWidth))} style={{ flexGrow: 0 }} contentContainerStyle={{ flexGrow: 0 }}>
            {introPages.map(p => <IntroCard key={p.key} page={p} width={pageWidth} />)}
          </ScrollView>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {introPages.map((p, i) => <Tap key={p.key} accessibilityRole="button" accessibilityLabel={`Go to intro page ${i + 1} of ${introPages.length}: ${p.title}`} accessibilityState={{ selected: i === introPage }} onPress={() => { setIntroPage(i); introRef.current?.scrollTo({ x: i * pageWidth, animated: true }); }} scaleTo={0.9} style={{ padding: 6 }}>
              <View accessible={false} style={{ height: 5, width: i === introPage ? 26 : 12, borderRadius: 4, backgroundColor: i === introPage ? colors.text : colors.border }} />
            </Tap>)}
          </View>
        </Reveal>}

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
