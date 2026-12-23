import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { authPalette, fontFamilies } from '../../theme/stockmateTheme';
import { useAppTheme } from '../../theme/ThemeProvider';

// Splash style: circular reveal. The brand frame (paper in light theme, ink in
// dark theme, matching the app) shows the logo, then a coral circle grows from
// the logo to fill the screen and hands off to the app — onboarding for
// first-time users, the shop tabs for returning users.
const useNativeDriver = Platform.OS !== 'web';
const CIRCLE = 160;
const TIMING = { logo: 460, tagline: 380, hold: 320, reveal: 560, fade: 200 };

export function SplashScreen({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const { colors, scheme } = useAppTheme();
  const logo = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const started = useRef(false);
  const finished = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = () => { if (!cancelled && !finished.current) { finished.current = true; doneRef.current(); } };
    const reset = () => { logo.setValue(1); text.setValue(1); reveal.setValue(1); fade.setValue(1); };

    AccessibilityInfo.isReduceMotionEnabled().then(reduceMotion => {
      if (cancelled) return;
      // Reduced motion: show the finished brand frame briefly, then open the app.
      if (reduceMotion) { reset(); timers.push(setTimeout(finish, 400)); return; }
      const animation = Animated.sequence([
        Animated.parallel([
          Animated.timing(logo, { toValue: 1, duration: TIMING.logo, easing: Easing.out(Easing.cubic), useNativeDriver }),
          Animated.timing(text, { toValue: 1, duration: TIMING.tagline, delay: 220, easing: Easing.out(Easing.cubic), useNativeDriver }),
        ]),
        Animated.delay(TIMING.hold),
        Animated.parallel([
          Animated.timing(logo, { toValue: 0, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver }),
          Animated.timing(text, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver }),
          Animated.timing(reveal, { toValue: 1, duration: TIMING.reveal, easing: Easing.inOut(Easing.cubic), useNativeDriver }),
        ]),
        Animated.timing(fade, { toValue: 0, duration: TIMING.fade, easing: Easing.out(Easing.quad), useNativeDriver }),
      ]);
      animation.start(({ finished: completed }) => { if (completed) finish(); });
      return () => animation.stop();
    }).catch(() => finish());

    return () => { cancelled = true; timers.forEach(clearTimeout); };
  }, [ready, logo, text, reveal, fade]);

  const maxScale = Math.hypot(width, height) / CIRCLE + 0.5;
  const scale = reveal.interpolate({ inputRange: [0, 1], outputRange: [0.001, maxScale] });
  const headingFont = ready ? fontFamilies.heading : undefined;
  const bodyFont = ready ? fontFamilies.body : undefined;

  return (
    <Animated.View accessible accessibilityRole="image" accessibilityLabel="StockMate splash screen. Stock, sales and receipts on this device." style={[styles.root, { backgroundColor: colors.background, opacity: fade }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
        <View style={[styles.goldShape, { opacity: scheme === 'dark' ? 0.55 : 1 }]} />
        <View style={[styles.leafShape, { opacity: scheme === 'dark' ? 0.55 : 1 }]} />
      </View>
      <View style={styles.content}>
        <Animated.View style={{ opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }] }}>
          <View style={[styles.tile, { backgroundColor: colors.primary }]}>
            <Svg width={58} height={58} viewBox="0 0 32 32">
              <Rect x="5" y="12" width="22" height="15" rx="3" stroke={colors.onPrimary} strokeWidth="2" fill="none" />
              <Path d="M4 12L8 5h16l4 7M10 12v4m6-4v4m6-4v4" stroke={colors.onPrimary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Path d="M12 22l3 3 6-6" stroke={colors.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </View>
        </Animated.View>
        <Animated.View style={{ alignItems: 'center', gap: 8, opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
          <Text style={[styles.title, { color: colors.text, fontFamily: headingFont }]}>StockMate</Text>
          <Text style={[styles.tagline, { color: colors.muted, fontFamily: bodyFont }]}>Stock, sales and receipts on this device.</Text>
        </Animated.View>
      </View>
      <Animated.View pointerEvents="none" accessible={false} style={[styles.reveal, { backgroundColor: colors.accent, transform: [{ scale }] }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  goldShape: { position: 'absolute', left: -74, top: 68, width: 210, height: 210, borderRadius: 105, backgroundColor: authPalette.gold },
  leafShape: { position: 'absolute', right: -82, bottom: -70, width: 230, height: 230, borderRadius: 115, backgroundColor: authPalette.leaf },
  content: { alignItems: 'center', gap: 20, paddingHorizontal: 32 },
  tile: { width: 96, height: 96, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 40, lineHeight: 48, letterSpacing: -1, textAlign: 'center' },
  tagline: { fontSize: 16, lineHeight: 22, textAlign: 'center', maxWidth: 280 },
  reveal: { position: 'absolute', left: '50%', top: '50%', marginLeft: -CIRCLE / 2, marginTop: -CIRCLE / 2, width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2 },
});
