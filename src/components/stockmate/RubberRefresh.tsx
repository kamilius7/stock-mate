import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { tokens } from '../../theme/stockmateTheme';
import { useColors } from '../../theme/ThemeProvider';

// Refresh style 3: rubber line. Pulling stretches a coral line with rubber tension.
// If you let go early, the line springs back with a bounce. If you pull far enough,
// the line becomes a progress bar that fills while the shop data reloads.
const MAX_PULL = 96;
const TRIGGER = 48;
const LINE_WIDTH = 52;
const BAR_HEIGHT = 8;
const OPEN_HEIGHT = 26;
const MIN_REFRESH = 700;

type Props = ScrollViewProps & { onRefresh: () => Promise<unknown> | void; children: React.ReactNode };

export function RubberRefresh({ onRefresh, children, onScroll, style, ...rest }: Props) {
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);
  const scrollY = useRef(0);
  const phase = useRef<'idle' | 'pulling' | 'refreshing' | 'closing'>('idle');
  const pull = useRef(0);
  const widthRef = useRef(320);
  const mounted = useRef(true);
  const height = useRef(new Animated.Value(0)).current;
  const barWidth = useRef(new Animated.Value(LINE_WIDTH)).current;
  const fill = useRef(new Animated.Value(0)).current;
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  useEffect(() => () => { mounted.current = false; }, []);

  const reset = useCallback(() => {
    phase.current = 'idle';
    pull.current = 0;
    height.setValue(0);
    barWidth.setValue(LINE_WIDTH);
    fill.setValue(0);
    if (mounted.current) setRefreshing(false);
  }, [barWidth, fill, height]);

  // Let go before the trigger: close the space and let the line bounce back.
  const close = useCallback(() => {
    phase.current = 'closing';
    Animated.parallel([
      Animated.timing(height, { toValue: 0, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(fill, { toValue: 0, duration: 140, useNativeDriver: false }),
    ]).start(() => { if (mounted.current) reset(); });
    Animated.spring(barWidth, { toValue: LINE_WIDTH, friction: 3.2, tension: 140, useNativeDriver: false }).start();
  }, [barWidth, fill, height, reset]);

  // Let go after the trigger: the line stretches into a full bar and fills.
  const startRefresh = useCallback(() => {
    phase.current = 'refreshing';
    setRefreshing(true);
    fill.setValue(0);
    Animated.parallel([
      Animated.timing(height, { toValue: OPEN_HEIGHT, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.spring(barWidth, { toValue: Math.max(LINE_WIDTH, widthRef.current - 40), friction: 6, tension: 120, useNativeDriver: false }),
      Animated.timing(fill, { toValue: 0.85, duration: 850, easing: Easing.out(Easing.quad), useNativeDriver: false }),
    ]).start();
    const started = Date.now();
    Promise.resolve().then(() => onRefreshRef.current()).catch(() => undefined).finally(() => {
      const wait = Math.max(0, MIN_REFRESH - (Date.now() - started));
      setTimeout(() => {
        if (!mounted.current) return;
        Animated.timing(fill, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: false }).start(({ finished }) => {
          if (finished && mounted.current) close();
        });
      }, wait);
    });
  }, [barWidth, close, fill, height]);

  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => phase.current === 'idle' && scrollY.current <= 0.5 && g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderGrant: () => { phase.current = 'pulling'; },
    onPanResponderMove: (_, g) => {
      if (phase.current !== 'pulling') return;
      // Rubber band: each extra pixel of drag adds less travel.
      const drag = Math.max(0, g.dy);
      const eased = MAX_PULL * (1 - 1 / ((drag * 0.8) / MAX_PULL + 1));
      pull.current = eased;
      height.setValue(eased);
      barWidth.setValue(LINE_WIDTH * (1 + 0.5 * (eased / MAX_PULL)));
    },
    onPanResponderRelease: () => {
      if (phase.current !== 'pulling') return;
      if (pull.current >= TRIGGER) startRefresh();
      else close();
    },
    onPanResponderTerminate: () => {
      if (phase.current === 'pulling') close();
    },
  }), [barWidth, close, height, startRefresh]);

  return <View
    style={styles.wrap}
    onLayout={e => { widthRef.current = e.nativeEvent.layout.width; }}
    {...pan.panHandlers}
  >
    <Animated.View
      style={[styles.header, { height, backgroundColor: colors.background }]}
      accessible={refreshing}
      accessibilityRole={refreshing ? 'progressbar' : undefined}
      accessibilityLabel={refreshing ? 'Refreshing shop data' : undefined}
    >
      <Animated.View style={[styles.bar, { width: barWidth, backgroundColor: refreshing ? colors.sage : colors.accent }]}>
        {refreshing && <Animated.View style={[styles.fill, { width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: colors.accent }]} />}
      </Animated.View>
    </Animated.View>
    <ScrollView
      {...rest}
      style={[{ flex: 1 }, style]}
      scrollEventThrottle={16}
      onScroll={e => { scrollY.current = e.nativeEvent.contentOffset.y; onScroll?.(e); }}
    >
      {children}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: { width: '100%', maxWidth: tokens.contentWidth, alignSelf: 'center', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  bar: { height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: BAR_HEIGHT / 2 },
});
