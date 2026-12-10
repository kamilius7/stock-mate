import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';

export const nativeDriver = Platform.OS !== 'web';
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Fade + rise on mount. Items stagger via `index`. Honors the system reduce-motion setting. */
export function Reveal({ children, index = 0, style }: { children: React.ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  const { reduceMotion } = useAppTheme();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, { toValue: 1, duration: 420, delay: Math.min(index, 8) * 55, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [index, progress, reduceMotion]);
  return <Animated.View style={[{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }, style]}>{children}</Animated.View>;
}

/** Pressable with a springy scale-down, used by every tappable tile, chip and button. */
export function Tap({ style, scaleTo = 0.96, children, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scaleTo?: number }) {
  const { reduceMotion } = useAppTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (value: number) => { if (!reduceMotion) Animated.spring(scale, { toValue: value, speed: 40, bounciness: 6, useNativeDriver: nativeDriver }).start(); };
  return <AnimatedPressable {...rest} onPressIn={e => { to(scaleTo); rest.onPressIn?.(e); }} onPressOut={e => { to(1); rest.onPressOut?.(e); }} style={[style, { transform: [{ scale }] }]}>{children}</AnimatedPressable>;
}
