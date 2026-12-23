import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { Button, Dialog, Portal, Text, TextInput } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { router } from 'expo-router';
import { tokens } from '../../theme/stockmateTheme';
import { useColors, useCommon } from '../../theme/ThemeProvider';
import { Icon, type IconName } from './icons';
import { Reveal, Tap } from './motion';

export { Icon, type IconName } from './icons';

export function BrandMark({ size = 44 }: { size?: number }) {
  const colors = useColors();
  return <View accessible={false} style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Svg width={size * .62} height={size * .62} viewBox="0 0 32 32"><Rect x="5" y="12" width="22" height="15" rx="3" stroke={colors.onPrimary} strokeWidth="2" fill="none" /><Path d="M4 12L8 5h16l4 7M10 12v4m6-4v4m6-4v4M12 22l3 3 6-6" stroke={colors.onPrimary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg></View>;
}
export function IconBadge({ name, size = 44, color, bg, iconSize }: { name: IconName; size?: number; color?: string; bg?: string; iconSize?: number }) {
  const colors = useColors();
  return <View accessible={false} style={{ width: size, height: size, borderRadius: size * 0.34, backgroundColor: bg ?? colors.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={iconSize ?? Math.round(size * 0.48)} color={color ?? colors.text} /></View>;
}
export function IconTap({ name, label, onPress, size = 48, filled = false }: { name: IconName; label: string; onPress: () => void; size?: number; filled?: boolean }) {
  const colors = useColors();
  return <Tap accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? colors.primary : colors.surface, borderWidth: filled ? 0 : 1, borderColor: colors.border }}><Icon name={name} size={20} color={filled ? colors.onPrimary : colors.text} /></Tap>;
}
export function StockMateButton({ children, onPress, mode = 'contained', icon, disabled, loading }: { children: string; onPress: () => void; mode?: 'contained' | 'outlined' | 'text' | 'contained-tonal'; icon?: IconName; disabled?: boolean; loading?: boolean }) {
  const colors = useColors();
  return <Button mode={mode} onPress={onPress} disabled={disabled || loading} loading={loading} accessibilityLabel={children}
    theme={mode === 'contained' && ['Sell', 'Record sale', 'Record another sale'].includes(children) ? { colors: { primary: colors.accent, onPrimary: colors.onAccent } } : undefined}
    icon={icon ? ({ size, color }) => <Icon name={icon} size={size} color={color} /> : undefined}
    style={{ borderRadius: tokens.button.radius, borderColor: colors.border }} contentStyle={{ minHeight: tokens.button.height, paddingHorizontal: 4 }} labelStyle={{ marginVertical: 12 }}>{children}</Button>;
}
export function Screen({ title, subtitle, back = false, onBack, children, footer }: { title: string; subtitle?: string; back?: boolean; onBack?: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const common = useCommon();
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 20, width: '100%', maxWidth: tokens.contentWidth, alignSelf: 'center', paddingBottom: footer ? 24 : 32 + (back ? insets.bottom : 0) }}>
      <Reveal style={{ gap: 14 }}>{back && <View style={{ alignSelf: 'flex-start' }}><IconTap name="arrow-left" label="Back" onPress={onBack ?? (() => router.canGoBack() ? router.back() : router.replace('/'))} /></View>}
        <View style={{ gap: 4 }}><Text variant="headlineLarge" accessibilityRole="header">{title}</Text>{subtitle && <Text variant="bodyLarge" style={common.muted}>{subtitle}</Text>}</View>
      </Reveal><Reveal index={1} style={{ gap: 20 }}>{children}</Reveal>
    </ScrollView>
    {footer && <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: Math.max(14, back ? insets.bottom : 0), gap: 10, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}><View style={{ width: '100%', maxWidth: tokens.contentWidth, alignSelf: 'center', gap: 10 }}>{footer}</View></View>}
  </KeyboardAvoidingView></SafeAreaView>;
}
export function Card({ children, tone = 'white' }: { children: React.ReactNode; tone?: 'white' | 'sage' | 'warning' }) {
  const colors = useColors();
  return <View style={{ borderWidth: 1, borderColor: tone === 'white' ? colors.border : 'transparent', padding: 20, borderRadius: tokens.radius.lg, gap: 14, backgroundColor: tone === 'sage' ? colors.sage : tone === 'warning' ? colors.warningBg : colors.surface }}>{children}</View>;
}
export function Heading({ children, action, onPress, count }: { children: string; action?: string; onPress?: () => void; count?: number }) {
  const colors = useColors();
  const common = useCommon();
  return <View style={[common.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}><View style={common.row}><Text variant="titleLarge" accessibilityRole="header">{children}</Text>{count !== undefined && <Text style={{ backgroundColor: colors.accent, color: colors.onAccent, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden', fontSize: 15 }}>{count}</Text>}</View>{action && <Button mode="text" onPress={onPress} contentStyle={{ minHeight: 48 }} labelStyle={{ marginHorizontal: 0 }}>{action}</Button>}</View>;
}
export function Info({ children, warning = false }: { children: string; warning?: boolean }) {
  const colors = useColors();
  return <View style={{ padding: 16, borderRadius: tokens.radius.md, backgroundColor: warning ? colors.warningBg : colors.infoBg, gap: 12, flexDirection: 'row', alignItems: 'flex-start' }}><Icon name={warning ? 'triangle-alert' : 'info'} size={20} color={warning ? colors.warning : colors.info} /><Text variant="bodyMedium" style={{ flex: 1, color: warning ? colors.warning : colors.info }}>{children}</Text></View>;
}
export function ErrorMessage({ message }: { message: string }) {
  const colors = useColors();
  return message ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" variant="bodyMedium" style={{ color: colors.error, padding: 12, borderRadius: 12, backgroundColor: colors.errorBg, overflow: 'hidden' }}>{message}</Text> : null;
}
export function Field({ label, value, onChangeText, placeholder, numeric = false, optional = false, error, helper, multiline = false, secret = false }: { label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; numeric?: boolean; optional?: boolean; error?: string; helper?: string; multiline?: boolean; secret?: boolean }) {
  const colors = useColors();
  const common = useCommon();
  const fullLabel = `${label} (${optional ? 'optional' : 'required'})`;
  return <View style={{ gap: 6 }}><Text variant="bodyMedium">{fullLabel}</Text><TextInput mode="outlined" value={value} onChangeText={onChangeText} accessibilityLabel={fullLabel} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={numeric ? 'number-pad' : 'default'} inputMode={numeric ? 'numeric' : 'text'} multiline={multiline} secureTextEntry={secret} autoCapitalize={secret ? 'none' : 'sentences'} autoCorrect={!secret} error={!!error} style={{ backgroundColor: colors.surface, fontSize: 18 }} outlineColor={colors.border} activeOutlineColor={colors.text} outlineStyle={{ borderRadius: 14 }} />{error ? <ErrorMessage message={error} /> : helper ? <Text variant="bodyMedium" style={common.muted}>{helper}</Text> : null}</View>;
}
export function Search({ value, onChangeText, placeholder = 'Search name or SKU' }: { value: string; onChangeText: (v: string) => void; placeholder?: string }) {
  const colors = useColors();
  return <TextInput mode="outlined" value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} accessibilityLabel={placeholder} outlineColor={colors.border} activeOutlineColor={colors.text} outlineStyle={{ borderRadius: 16 }} style={{ backgroundColor: colors.surface, fontSize: 16 }} left={<TextInput.Icon icon="search" />} right={value ? <TextInput.Icon icon="x" accessibilityLabel="Clear search" onPress={() => onChangeText('')} /> : undefined} />;
}
export function Choices<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const colors = useColors();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{options.map(option => { const on = value === option.value; return <Tap key={option.value} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ selected: on }} onPress={() => onChange(option.value)} style={{ borderRadius: 16, backgroundColor: on ? colors.primary : colors.surface, borderWidth: 1, borderColor: on ? colors.primary : colors.border, flexGrow: 1, minHeight: 50, paddingHorizontal: 14, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>{on && <Icon name="check" size={16} color={colors.onPrimary} />}<Text variant="bodyMedium" style={{ color: on ? colors.onPrimary : colors.text, fontWeight: on ? '700' : '400' }}>{option.label}</Text></Tap>; })}</View>;
}
export function EmptyState({ kind, title, message, action, onPress }: { kind: 'inventory' | 'sales'; title: string; message: string; action?: string; onPress?: () => void }) {
  const colors = useColors();
  return <Card><View style={{ alignItems: 'center', gap: 14, paddingVertical: 8 }}>
    <View accessible={false} style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Icon name={kind === 'inventory' ? 'package-open' : 'receipt-text'} size={32} color={colors.text} strokeWidth={1.6} /></View></View>
    <Text variant="titleLarge" style={{ textAlign: 'center' }}>{title}</Text><Text variant="bodyLarge" style={{ textAlign: 'center', color: colors.muted }}>{message}</Text>{action && onPress && <StockMateButton onPress={onPress}>{action}</StockMateButton>}</View></Card>;
}
export function ConfirmDialog({ visible, title, children, onCancel, onConfirm, busy, confirmLabel = 'Confirm' }: { visible: boolean; title: string; children: React.ReactNode; onCancel: () => void; onConfirm: () => void; busy?: boolean; confirmLabel?: string }) {
  const { height } = useWindowDimensions();
  const colors = useColors();
  return <Portal><Dialog visible={visible} onDismiss={busy ? undefined : onCancel} dismissable={!busy} style={{ backgroundColor: colors.raised, borderRadius: 28, maxWidth: tokens.contentWidth, width: '90%', alignSelf: 'center' }}><Dialog.Title>{title}</Dialog.Title><Dialog.ScrollArea style={{ borderTopWidth: 0, borderBottomWidth: 0, maxHeight: Math.min(360, Math.max(100, height - 250)) }}><ScrollView contentContainerStyle={{ gap: 16, paddingVertical: 8 }}>{children}</ScrollView></Dialog.ScrollArea><Dialog.Actions style={{ flexWrap: 'wrap', gap: 8 }}><StockMateButton mode="text" onPress={onCancel} disabled={busy}>Cancel</StockMateButton><StockMateButton onPress={onConfirm} loading={busy}>{confirmLabel}</StockMateButton></Dialog.Actions></Dialog></Portal>;
}
export function QuantityControls({ name, quantity, onDecrease, onIncrease, max }: { name: string; quantity: number; onDecrease: () => void; onIncrease: () => void; max: number }) {
  const colors = useColors();
  const common = useCommon();
  const step = (label: string, icon: IconName, onPress: () => void, disabled = false) => <Tap accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} scaleTo={0.9} style={{ width: 48, height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}><Icon name={icon} size={20} /></Tap>;
  return <View style={[common.row, { gap: 8 }]}>{step(`Remove one ${name}`, 'minus', onDecrease)}<Text style={[common.money, { minWidth: 28, textAlign: 'center', fontSize: 18 }]} accessibilityLabel={`${quantity} units`}>{quantity}</Text>{step(`Add one ${name}`, 'plus', onIncrease, quantity >= max)}</View>;
}
