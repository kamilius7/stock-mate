import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { fontFamilies, tokens } from '../../theme/stockmateTheme';
import { useAppTheme, useColors } from '../../theme/ThemeProvider';
import { Icon, type IconName } from './icons';
import { Reveal, Tap } from './motion';
import { RubberRefresh } from './RubberRefresh';

/** Shared type + layout styles for the bento screens, derived from the active palette. */
export function useMarket() {
  const colors = useColors();
  return useMemo(() => StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { width: '100%', maxWidth: tokens.contentWidth, alignSelf: 'center' },
    body: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
    heading: { fontFamily: fontFamilies.heading, fontSize: 18, lineHeight: 26, color: colors.text, letterSpacing: -0.2 },
    title: { fontFamily: fontFamilies.heading, fontSize: 30, lineHeight: 38, color: colors.text, letterSpacing: -0.8 },
    label: { fontFamily: fontFamilies.body, fontSize: 14, lineHeight: 20, color: colors.text },
    small: { fontFamily: fontFamilies.body, fontSize: 13, lineHeight: 18, color: colors.muted },
    number: { fontFamily: fontFamilies.number, fontVariant: ['tabular-nums'] },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  }), [colors]);
}

/** Scrolling tab screen with a quiet header (eyebrow, title, trailing actions).
 *  Pass onRefresh to get the rubber-line pull-to-refresh gesture on the screen. */
export function TabScreen({ title, eyebrow, right, children, keyboard = false, onRefresh }: { title: string; eyebrow?: string; right?: React.ReactNode; children: React.ReactNode; keyboard?: boolean; onRefresh?: () => Promise<void> }) {
  const market = useMarket();
  const body = <>
    <Reveal style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 }}>
      <View style={{ flex: 1, minWidth: 0 }}>{!!eyebrow && <Text style={market.small}>{eyebrow}</Text>}<Text accessibilityRole="header" style={market.title}>{title}</Text></View>
      <View style={{ flexDirection: 'row', gap: 8 }}>{right}</View>
    </Reveal>
    <View style={market.body}>{React.Children.map(children, (child, i) => child ? <Reveal index={i + 1}>{child}</Reveal> : null)}</View>
  </>;
  return <SafeAreaView edges={['top', 'left', 'right']} style={market.screen}>
    {onRefresh
      ? <RubberRefresh onRefresh={onRefresh} keyboardShouldPersistTaps={keyboard ? 'handled' : undefined} showsVerticalScrollIndicator={false} contentContainerStyle={[market.content, { paddingBottom: 28 }]}>{body}</RubberRefresh>
      : <ScrollView keyboardShouldPersistTaps={keyboard ? 'handled' : undefined} showsVerticalScrollIndicator={false} contentContainerStyle={[market.content, { paddingBottom: 28 }]}>{body}</ScrollView>}
  </SafeAreaView>;
}

type Tone = 'surface' | 'hero' | 'sage' | 'warning' | 'soft';
/** A bento tile: rounded, bordered, optionally tappable. */
export function Tile({ children, tone = 'surface', onPress, label, style }: { children: React.ReactNode; tone?: Tone; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  const bg = { surface: colors.surface, hero: colors.hero, sage: colors.sage, warning: colors.warningBg, soft: colors.soft }[tone];
  const base: ViewStyle = { backgroundColor: bg, borderRadius: tokens.radius.xl - 4, padding: 18, gap: 8, borderWidth: 1, borderColor: tone === 'surface' || tone === 'hero' ? colors.border : 'transparent', overflow: 'hidden' };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return <Tap accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[base, style]}>{children}</Tap>;
}
export function Chip({ label, icon, active = false, onPress, radio = false }: { label: string; icon?: IconName; active?: boolean; onPress: () => void; radio?: boolean }) {
  const colors = useColors();
  const market = useMarket();
  return <Tap accessibilityRole={radio ? 'radio' : 'button'} accessibilityLabel={label} accessibilityState={radio ? { selected: active } : undefined} onPress={onPress} scaleTo={0.94} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }}>
    {icon && <Icon name={icon} size={15} color={active ? colors.onPrimary : colors.text} />}<Text style={[market.label, market.number, { color: active ? colors.onPrimary : colors.text, fontSize: 13 }]}>{label}</Text></Tap>;
}
export function SectionTitle({ title, trailing }: { title: string; trailing?: React.ReactNode }) {
  const market = useMarket();
  return <View style={[market.section, { paddingTop: 8 }]}><Text accessibilityRole="header" style={market.heading}>{title}</Text>{trailing}</View>;
}
export function Pill({ label, tone = 'success', icon }: { label: string; tone?: 'success' | 'warning' | 'info'; icon?: IconName }) {
  const colors = useColors();
  const market = useMarket();
  const [bg, fg] = tone === 'warning' ? [colors.warningBg, colors.warning] : tone === 'info' ? [colors.infoBg, colors.info] : [colors.sage, colors.success];
  return <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, backgroundColor: bg }}>{icon && <Icon name={icon} size={13} color={fg} />}<Text style={[market.small, market.number, { color: fg }]}>{label}</Text></View>;
}
/** Width animates to its target; skips motion when the system asks for reduced motion. */
export function ProgressBar({ ratio, color }: { ratio: number; color: string }) {
  const colors = useColors();
  const { reduceMotion } = useAppTheme();
  const value = useRef(new Animated.Value(reduceMotion ? ratio : 0)).current;
  useEffect(() => {
    if (reduceMotion) { value.setValue(ratio); return; }
    const animation = Animated.timing(value, { toValue: ratio, duration: 650, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [ratio, reduceMotion, value]);
  return <View accessible={false} style={{ flex: 1, minWidth: 40, height: 5, borderRadius: 5, backgroundColor: colors.soft, overflow: 'hidden' }}><Animated.View style={{ height: 5, borderRadius: 5, backgroundColor: color, width: value.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /></View>;
}
export function ThemeToggle() {
  const { scheme, toggle, colors } = useAppTheme();
  const next = scheme === 'dark' ? 'light' : 'dark';
  return <Tap accessibilityRole="button" accessibilityLabel={`Switch to ${next} theme`} onPress={toggle} scaleTo={0.88} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Icon name={scheme === 'dark' ? 'sun' : 'moon'} size={20} /></Tap>;
}
export function RoundAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const colors = useColors();
  return <Tap accessibilityRole="button" accessibilityLabel={label} onPress={onPress} scaleTo={0.88} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={21} color={colors.onPrimary} /></Tap>;
}
