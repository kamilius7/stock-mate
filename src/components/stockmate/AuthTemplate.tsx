import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Button, Dialog, Portal, Text, TouchableRipple } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { authPalette, fontFamilies, tokens } from '../../theme/stockmateTheme';
import { useColors } from '../../theme/ThemeProvider';
import { Icon } from './ui';

/**
 * Shared login/sign-up template: paper backdrop with quiet gold/leaf shapes,
 * ink header card, overlapping surface card, flat pill fields with a password
 * eye toggle, and an ink pill primary button. Theme-aware (light/dark) and
 * adapted from the earlier auth branch to the app's current palette.
 * No third-party sign-in button: the app has no internet permission, so a
 * Google option could never work here.
 */

export function AuthScaffold({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const dim = colors.text === '#FAFAF9' ? 0.55 : 1; // soften the shapes on dark
  return <SafeAreaView edges={['top', 'left', 'right']} style={[auth.screen, { backgroundColor: colors.background }]}>
    <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: -130, bottom: -90, width: 330, height: 330, borderRadius: 165, backgroundColor: colors.soft, opacity: dim }} />
      <View style={{ position: 'absolute', right: -150, top: -110, width: 350, height: 350, borderRadius: 175, backgroundColor: colors.soft, opacity: dim }} />
    </View>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 16, paddingTop: 24, paddingBottom: Math.max(24, insets.bottom + 16) }}>
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
          <View style={[auth.header, { backgroundColor: colors.hero }]}>
            <View pointerEvents="none" accessible={false} style={{ position: 'absolute', left: -58, top: 86, width: 172, height: 172, borderRadius: 86, backgroundColor: authPalette.gold, opacity: 0.85 * dim }} />
            <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -46, bottom: -64, width: 176, height: 176, borderRadius: 88, backgroundColor: authPalette.leaf, opacity: 0.85 * dim }} />
            <Text accessibilityRole="header" style={[auth.title, { color: colors.onHero }]}>{title}</Text>
            {subtitle ? <Text style={[auth.subtitle, { color: colors.heroMuted }]}>{subtitle}</Text> : null}
          </View>
          <View style={[auth.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function AuthField({ label, value, onChangeText, placeholder, autoComplete }: { label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; autoComplete?: React.ComponentProps<typeof TextInput>['autoComplete'] }) {
  const colors = useColors();
  return <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder ?? label} placeholderTextColor={colors.muted} autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete} style={[auth.field, { backgroundColor: colors.soft, color: colors.text }]} />;
}

export function PasswordField({ label = 'Password', value, onChangeText, visible, onToggle, autoComplete = 'current-password' }: { label?: string; value: string; onChangeText: (v: string) => void; visible: boolean; onToggle: () => void; autoComplete?: 'current-password' | 'new-password' }) {
  const colors = useColors();
  return <View style={{ flexDirection: 'row', gap: 6 }}>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={label} placeholderTextColor={colors.muted} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete} style={[auth.field, { flex: 1, minWidth: 0, backgroundColor: colors.soft, color: colors.text }]} />
    <TouchableRipple onPress={onToggle} accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'} borderless style={[auth.eye, { backgroundColor: colors.soft }]}>
      <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}><Icon name={visible ? 'eye-off' : 'eye'} size={20} color={colors.text} /></View>
    </TouchableRipple>
  </View>;
}

export function AuthPrimaryButton({ label, onPress, loading, disabled }: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  const colors = useColors();
  return <Button mode="contained" onPress={onPress} loading={loading} disabled={disabled || loading} accessibilityLabel={label} theme={{ colors: { primary: colors.text, onPrimary: colors.background } }} style={{ borderRadius: 28 }} contentStyle={{ minHeight: 56 }} labelStyle={{ fontFamily: fontFamilies.number, fontSize: 16, marginVertical: 14 }}>{label}</Button>;
}

export function AuthSwitchLine({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  const colors = useColors();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6 }}>
    <Text style={[auth.switchText, { color: colors.text }]}>{text}</Text>
    <Text accessibilityRole="link" onPress={onPress} style={[auth.switchText, auth.link, { color: colors.text, fontFamily: fontFamilies.number, paddingVertical: 12, paddingHorizontal: 4 }]}>{action}</Text>
  </View>;
}

export function AuthNote({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return <Text style={[auth.terms, { color: colors.muted }]}>{children}</Text>;
}

export function AuthInfoDialog({ visible, title, body, onClose }: { visible: boolean; title: string; body: string[]; onClose: () => void }) {
  const colors = useColors();
  return <Portal><Dialog visible={visible} onDismiss={onClose} style={{ backgroundColor: colors.raised, borderRadius: 24, maxWidth: tokens.contentWidth, width: '90%', alignSelf: 'center' }}>
    <Dialog.Title>{title}</Dialog.Title>
    <Dialog.ScrollArea style={{ borderTopWidth: 0, borderBottomWidth: 0 }}>
      <ScrollView contentContainerStyle={{ paddingVertical: 8, gap: 12 }}>{body.map(paragraph => <Text key={paragraph} variant="bodyMedium">{paragraph}</Text>)}</ScrollView>
    </Dialog.ScrollArea>
    <Dialog.Actions><Button mode="text" onPress={onClose} contentStyle={{ minHeight: 48 }}>Close</Button></Dialog.Actions>
  </Dialog></Portal>;
}

/** Honest on-device wording for the privacy/terms links on the sign-up screen. */
export const privacyBody = [
  'StockMate stores your logins and shop data only on this device, in the app’s private storage. Nothing is sent to a server, and there is no cloud backup, advertising or tracking.',
  'Passwords and recovery codes are kept as salted hashes, never as plain text. Removing the app or clearing its storage deletes your logins, shop, stock and sales permanently.',
];
export const termsBody = [
  'StockMate is provided as-is for recording stock and sales. It does not process payments, taxes or discounts.',
  'You are responsible for the accuracy of the records you enter and for keeping this device secure. Anyone with this device and a login can open this shop.',
  'These on-device logins are a convenience lock, not hosted service accounts. Keep passwords and recovery codes safe.',
];

export const auth = StyleSheet.create({
  screen: { flex: 1 },
  header: { borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 48, paddingBottom: 88, paddingHorizontal: 24, overflow: 'hidden', alignItems: 'center', gap: 8 },
  title: { fontFamily: fontFamilies.heading, fontSize: 30, lineHeight: 38, textAlign: 'center', maxWidth: 260 },
  subtitle: { fontFamily: fontFamilies.body, fontSize: 14, lineHeight: 20, textAlign: 'center', maxWidth: 280 },
  card: { borderRadius: 32, marginTop: -48, padding: 20, gap: 14, borderWidth: 1, shadowColor: '#1B2B33', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  field: { height: 56, borderRadius: 28, paddingHorizontal: 20, fontSize: 16, fontFamily: fontFamilies.body },
  eye: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden' },
  terms: { fontFamily: fontFamilies.body, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  link: { textDecorationLine: 'underline' },
  switchText: { fontFamily: fontFamilies.body, fontSize: 15, lineHeight: 22, textAlign: 'center' },
});
