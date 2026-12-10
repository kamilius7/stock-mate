import React, { useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Platform, View, useWindowDimensions } from 'react-native';
import { Text } from 'react-native-paper';
import { router, Tabs } from 'expo-router';
import Svg, { G, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontFamilies, tokens } from '../../theme/stockmateTheme';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useShop } from '../../state/ShopProvider';
import { Icon, type IconName } from './icons';
import { nativeDriver, Tap } from './motion';

type Props = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];
const icons: Record<string, IconName> = { index: 'house', inventory: 'package', sales: 'receipt-text', more: 'layout-grid' };

// Geometry of the floating bar. The centre carries a smooth bowl that cradles the round Sell button.
const BAR_HEIGHT = 84;
const TOP_ROOM = 26; // transparent room above the bar for the button that rises out of it
const FAB = 62;
const FAB_CENTER_Y = 14; // distance from bar top to button centre
const NOTCH_DEPTH = 50;
const NOTCH_HALF = 68;
const CENTER_GAP = 116;
const RADIUS = 28;

function barPath(w: number) {
  const cx = w / 2; const r = RADIUS; const h = BAR_HEIGHT;
  return `M${r} 0H${cx - NOTCH_HALF}C${cx - 42} 0 ${cx - 38} ${NOTCH_DEPTH} ${cx} ${NOTCH_DEPTH}C${cx + 38} ${NOTCH_DEPTH} ${cx + 42} 0 ${cx + NOTCH_HALF} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
}

function TabItem({ label, icon, selected, onPress, onLongPress }: { label: string; icon: IconName; selected: boolean; onPress: () => void; onLongPress: () => void }) {
  const { colors, reduceMotion } = useAppTheme();
  const lift = useRef(new Animated.Value(selected ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { lift.setValue(selected ? 1 : 0); return; }
    Animated.spring(lift, { toValue: selected ? 1 : 0, speed: 16, bounciness: 14, useNativeDriver: nativeDriver }).start();
  }, [selected, lift, reduceMotion]);
  const color = selected ? colors.text : colors.navIdle;
  return <Tap accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} onLongPress={onLongPress} scaleTo={0.9} style={{ flex: 1, minWidth: 0, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
    <Animated.View style={{ transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }, { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}><Icon name={icon} size={22} color={color} strokeWidth={selected ? 2.4 : 1.9} /></Animated.View>
    <Text numberOfLines={1} style={{ fontFamily: selected ? fontFamilies.number : fontFamilies.body, fontSize: 12, lineHeight: 16, color, fontWeight: selected ? '700' : '400' }}>{label}</Text>
  </Tap>;
}

export function BottomTabBar({ state, descriptors, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, reduceMotion } = useAppTheme();
  const window = useWindowDimensions();
  const { setCart, setPayment } = useShop();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [measured, setMeasured] = useState(0);
  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    const shown = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardVisible(true));
    const hidden = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardVisible(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);
  useEffect(() => {
    if (reduceMotion) { pop.setValue(1); return; }
    Animated.spring(pop, { toValue: 1, delay: 180, speed: 10, bounciness: 12, useNativeDriver: nativeDriver }).start();
  }, [pop, reduceMotion]);
  if (keyboardVisible) return null;
  const width = measured || Math.min(window.width, tokens.contentWidth) - 28;
  function sell() { setCart({}); setPayment('Cash'); router.push('/sales/new'); }
  function tab(route: Props['state']['routes'][number], index: number) {
    const selected = state.index === index;
    const label = descriptors[route.key].options.title ?? route.name;
    return <TabItem key={route.key} label={label} icon={icons[route.name] ?? 'layout-grid'} selected={selected}
      onPress={() => { const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true }); if (!selected && !event.defaultPrevented) navigation.navigate(route.name); }}
      onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })} />;
  }
  const bottom = Math.max(12, insets.bottom - 4);
  const path = barPath(width - 1);
  return <View style={{ width: '100%', maxWidth: tokens.contentWidth, alignSelf: 'center', paddingHorizontal: 14, paddingTop: TOP_ROOM, paddingBottom: bottom }}>
    <View onLayout={e => setMeasured(Math.round(e.nativeEvent.layout.width))} style={{ height: BAR_HEIGHT }}>
      <Svg accessible={false} width={width} height={BAR_HEIGHT + 24} style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}>
        {[[2, 0.02], [4, 0.02], [7, 0.018], [10, 0.014], [14, 0.01]].map(([dy, opacity]) => <G key={dy} y={dy}><Path d={path} fill={colors.shadow} opacity={opacity} /></G>)}
        <G x={0.5} y={0.5}><Path d={path} fill={colors.navBar} stroke={colors.navBorder} strokeWidth={1} /></G>
      </Svg>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', height: BAR_HEIGHT - 20, paddingTop: 10 }}>
        <View style={{ flex: 1, flexDirection: 'row' }}>{state.routes.slice(0, 2).map((route, index) => tab(route, index))}</View>
        <View style={{ width: CENTER_GAP }} />
        <View style={{ flex: 1, flexDirection: 'row' }}>{state.routes.slice(2).map((route, index) => tab(route, index + 2))}</View>
      </View>
      <View pointerEvents="none" accessible={false} style={{ position: 'absolute', bottom: 9, alignSelf: 'center', width: Math.round(width * 0.36), height: 4, borderRadius: 2, backgroundColor: colors.soft }} />
    </View>
    <Animated.View style={{ position: 'absolute', left: 14 + width / 2 - FAB / 2, top: TOP_ROOM + FAB_CENTER_Y - FAB / 2, width: FAB, height: FAB, opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
      <Tap accessibilityRole="button" accessibilityLabel="Sell. Start a new sale" onPress={sell} scaleTo={0.9} style={{ width: FAB, height: FAB, borderRadius: FAB / 2, backgroundColor: colors.navFab, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 8px 16px rgba(0,0,0,0.28)' }}>
        <Icon name="shopping-bag" size={24} color={colors.onNavFab} />
      </Tap>
    </Animated.View>
  </View>;
}
