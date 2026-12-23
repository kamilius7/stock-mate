import React, { useState } from 'react';
import { ImageBackground, View } from 'react-native';
import { Stack } from 'expo-router';
import { PaperProvider, Snackbar } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Sora_600SemiBold } from '@expo-google-fonts/sora';
import { ShopProvider, useShop } from '../state/ShopProvider';
import { createTheme, tokens } from '../theme/stockmateTheme';
import { ThemeProvider, useAppTheme } from '../theme/ThemeProvider';
import { SplashScreen } from '../components/stockmate/SplashScreen';
import { PaperIcon } from '../components/stockmate/icons';

export const unstable_settings = { initialRouteName: '(tabs)' };
function Navigator() {
  const { notice, notify } = useShop();
  const { colors } = useAppTheme();
  return <><Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: 260, contentStyle: { backgroundColor: colors.background } }}><Stack.Screen name="(tabs)" options={{ animation: 'fade' }} /></Stack><Snackbar visible={!!notice} onDismiss={() => notify('')} duration={4500} action={{ label: 'Dismiss', onPress: () => notify('') }} style={{ marginBottom: 112, borderRadius: 18, backgroundColor: colors.text }} theme={{ colors: { inverseOnSurface: colors.background, inversePrimary: colors.accent } }}>{notice}</Snackbar></>;
}
function Shell() {
  const [bodyReady, bodyError] = useFonts({ Inter: Inter_400Regular, InterSemiBold: Inter_600SemiBold });
  // Sora is bundled with the app (@expo-google-fonts/sora), so headings also render offline.
  const [headingsReady, headingsError] = useFonts({ SoraSemiBold: Sora_600SemiBold });
  const [splashDone, setSplashDone] = useState(false);
  const { colors, scheme, reduceMotion } = useAppTheme();
  // Fall back to system fonts if a font cannot load instead of keeping the splash forever.
  const fontsReady = (bodyReady || !!bodyError) && (headingsReady || !!headingsError);
  return <>
    {fontsReady && <PaperProvider theme={createTheme(scheme, colors, bodyReady, headingsReady, reduceMotion)} settings={{ icon: PaperIcon }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} backgroundColor={colors.background} />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {/* eslint-disable-next-line @typescript-eslint/no-require-imports */}
        <ImageBackground source={require('../assets/market-texture.png')} resizeMode="cover" style={{ flex: 1 }} imageStyle={{ opacity: scheme === 'dark' ? 0.05 : 0.14 }}>
          <View style={{ flex: 1, width: '100%', maxWidth: tokens.contentWidth, alignSelf: 'center', backgroundColor: scheme === 'dark' ? 'rgba(10, 10, 11, 0.94)' : 'rgba(244, 244, 241, 0.92)' }}><ShopProvider><Navigator /></ShopProvider></View>
        </ImageBackground>
      </View>
    </PaperProvider>}
    {/* Brand launch screen: plays once fonts are ready, then reveals the app below. */}
    {!splashDone && <SplashScreen ready={fontsReady} onDone={() => setSplashDone(true)} />}
  </>;
}
export default function RootLayout() {
  return <SafeAreaProvider><ThemeProvider><Shell /></ThemeProvider></SafeAreaProvider>;
}
