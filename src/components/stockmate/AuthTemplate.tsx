import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Button, Dialog, Portal, Text, TouchableRipple } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { authPalette, colors, fontFamilies, tokens } from '../../theme/stockmateTheme';
import { Icon } from './ui';

// Shared login/sign-up template: sky backdrop, coral header with gold/leaf circles,
// overlapping white card, Google pill, flat pill fields and an ink pill button.
export function GoogleMark({ size = 22 }: { size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false} importantForAccessibility="no">
    <Path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <Path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <Path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <Path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </Svg>;
}
export function AuthScaffold({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return <SafeAreaView edges={['top', 'left', 'right']} style={auth.screen}>
    <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: -130, bottom: -90, width: 330, height: 330, borderRadius: 165, backgroundColor: authPalette.shape }} />
      <View style={{ position: 'absolute', right: -150, top: -110, width: 350, height: 350, borderRadius: 175, backgroundColor: authPalette.shape }} />
    </View>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16, paddingTop: 24, paddingBottom: Math.max(24, insets.bottom + 16) }}>
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
          <View style={auth.header}>
            <View pointerEvents="none" accessible={false} style={{ position: 'absolute', left: -58, top: 86, width: 172, height: 172, borderRadius: 86, backgroundColor: authPalette.gold }} />
            <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -46, bottom: -64, width: 176, height: 176, borderRadius: 88, backgroundColor: authPalette.leaf }} />
            <Text accessibilityRole="header" style={auth.title}>{title}</Text>
            {subtitle ? <Text style={auth.subtitle}>{subtitle}</Text> : null}
          </View>
          <View style={auth.card}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
export function GoogleButton({ onPress }: { onPress: () => void }) {
  return <TouchableRipple accessibilityRole="button" accessibilityLabel="Sign in with Google" onPress={onPress} borderless style={auth.google}>
    <View style={auth.googleRow}><GoogleMark /><Text style={auth.googleLabel}>Sign in with Google</Text></View>
  </TouchableRipple>;
}
export function OrDivider() {
  return <Text style={auth.or}>or</Text>;
}
export function AuthField({ label, value, onChangeText, placeholder, email = false, capitalize = 'none', autoComplete }: { label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; email?: boolean; capitalize?: 'none' | 'words'; autoComplete?: React.ComponentProps<typeof TextInput>['autoComplete'] }) {
  return <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder ?? label} placeholderTextColor={authPalette.placeholder} autoCapitalize={capitalize} autoCorrect={false} keyboardType={email ? 'email-address' : 'default'} inputMode={email ? 'email' : 'text'} autoComplete={autoComplete} style={auth.field} />;
}
export function PasswordField({ label = 'Password', value, onChangeText, visible, onToggle, autoComplete = 'current-password' }: { label?: string; value: string; onChangeText: (v: string) => void; visible: boolean; onToggle: () => void; autoComplete?: 'current-password' | 'new-password' }) {
  return <View style={{ flexDirection: 'row', gap: 6 }}>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={label} placeholderTextColor={authPalette.placeholder} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete} style={[auth.field, { flex: 1, minWidth: 0 }]} />
    <TouchableRipple onPress={onToggle} accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'} borderless style={auth.eye}>
      <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}><Icon name={visible ? 'eye-off' : 'eye'} size={20} color={colors.text} /></View>
    </TouchableRipple>
  </View>;
}
export function AuthPrimaryButton({ label, onPress, loading, disabled }: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  return <Button mode="contained" onPress={onPress} loading={loading} disabled={disabled || loading} accessibilityLabel={label} theme={{ colors: { primary: authPalette.ink, onPrimary: '#FFFFFF' } }} style={{ borderRadius: 28 }} contentStyle={{ minHeight: 56 }} labelStyle={{ fontFamily: fontFamilies.number, fontSize: 16, marginVertical: 14 }}>{label}</Button>;
}
export function TermsNote({ onPrivacy, onTerms }: { onPrivacy: () => void; onTerms: () => void }) {
  return <Text style={auth.terms}>Signing up for a StockMate account means you agree to the <Text accessibilityRole="link" onPress={onPrivacy} style={auth.link}>Privacy Policy</Text> and <Text accessibilityRole="link" onPress={onTerms} style={auth.link}>Terms of Service</Text>.</Text>;
}
export function AuthSwitchLine({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6 }}>
    <Text style={auth.switchText}>{text}</Text>
    <Text accessibilityRole="link" onPress={onPress} style={[auth.switchText, auth.link, { fontFamily: fontFamilies.number, paddingVertical: 12, paddingHorizontal: 4 }]}>{action}</Text>
  </View>;
}
export function AuthInfoDialog({ visible, title, body, onClose }: { visible: boolean; title: string; body: string[]; onClose: () => void }) {
  return <Portal><Dialog visible={visible} onDismiss={onClose} style={{ backgroundColor: colors.surface, borderRadius: 24, maxWidth: tokens.contentWidth, width: '90%', alignSelf: 'center' }}>
    <Dialog.Title>{title}</Dialog.Title>
    <Dialog.ScrollArea style={{ borderTopWidth: 0, borderBottomWidth: 0 }}>
      <ScrollView contentContainerStyle={{ paddingVertical: 8, gap: 12 }}>{body.map(paragraph => <Text key={paragraph} variant="bodyMedium">{paragraph}</Text>)}</ScrollView>
    </Dialog.ScrollArea>
    <Dialog.Actions><Button mode="text" onPress={onClose} contentStyle={{ minHeight: 48 }}>Close</Button></Dialog.Actions>
  </Dialog></Portal>;
}
export const privacyBody = [
  'StockMate stores your account and shop data only on this device, in the app’s local storage. Nothing is sent to a server, and there is no cloud backup, advertising or tracking.',
  'Your password is kept as a salted hash, never as plain text. Removing the app or clearing its storage deletes your account, shop, stock and sales permanently.',
];
export const termsBody = [
  'StockMate is provided as-is for recording stock and sales. It does not process payments, taxes or discounts.',
  'You are responsible for the accuracy of the records you enter and for keeping this device secure. Anyone with this device and your password can open this shop.',
  'This on-device account is a convenience lock, not a hosted service account. There is no online password recovery; keep your password safe.',
];
export const auth = StyleSheet.create({
  screen: { flex: 1, backgroundColor: authPalette.sky },
  header: { backgroundColor: colors.accent, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 48, paddingBottom: 88, paddingHorizontal: 24, overflow: 'hidden', alignItems: 'center', gap: 8 },
  title: { fontFamily: fontFamilies.heading, fontSize: 30, lineHeight: 38, color: '#FFFFFF', textAlign: 'center', maxWidth: 260 },
  subtitle: { fontFamily: fontFamilies.body, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.92)', textAlign: 'center', maxWidth: 280 },
  card: { backgroundColor: colors.surface, borderRadius: 32, marginTop: -48, padding: 20, gap: 14, shadowColor: '#1B2B33', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  google: { borderRadius: 28, borderWidth: 1, borderColor: authPalette.fieldBorder, backgroundColor: colors.surface, overflow: 'hidden' },
  googleRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 16 },
  googleLabel: { fontFamily: fontFamilies.number, fontSize: 16, color: colors.text },
  or: { fontFamily: fontFamilies.body, fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center' },
  field: { height: 56, borderRadius: 28, backgroundColor: authPalette.field, paddingHorizontal: 20, fontSize: 16, fontFamily: fontFamilies.body, color: colors.text },
  eye: { width: 56, height: 56, borderRadius: 28, backgroundColor: authPalette.field, overflow: 'hidden' },
  terms: { fontFamily: fontFamilies.body, fontSize: 13, lineHeight: 20, color: colors.muted, textAlign: 'center' },
  link: { textDecorationLine: 'underline', color: colors.text },
  switchText: { fontFamily: fontFamilies.body, fontSize: 15, lineHeight: 22, color: colors.text, textAlign: 'center' },
});
