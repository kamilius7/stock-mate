import React from 'react';
import { ImageBackground, View } from 'react-native';
import { Stack } from 'expo-router';
import { PaperProvider, Snackbar } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { AuthProvider, useAuth } from '../state/AuthProvider';
import { ShopProvider, useShop } from '../state/ShopProvider';
import { colors, createTheme, soraFontSource, tokens } from '../theme/stockmateTheme';
import { SkeletonScreen } from '../components/stockmate/SkeletonScreen';

export const unstable_settings = { initialRouteName: '(tabs)' };
function Navigator() {
  const { notice, notify } = useShop();
  const { account } = useAuth();
  return <><Stack screenOptions={{ headerShown: false, animation: 'fade', animationDuration: 220, contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Protected guard={!!account}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="inventory/new" />
      <Stack.Screen name="inventory/receive" />
      <Stack.Screen name="inventory/[productId]/index" />
      <Stack.Screen name="inventory/[productId]/edit" />
      <Stack.Screen name="inventory/[productId]/adjust" />
      <Stack.Screen name="sales/new" />
      <Stack.Screen name="sales/review" />
      <Stack.Screen name="sales/[saleId]" />
      <Stack.Screen name="settings/shop" />
    </Stack.Protected>
    <Stack.Protected guard={!account}>
      <Stack.Screen name="(auth)" />
    </Stack.Protected>
  </Stack><Snackbar visible={!!notice} onDismiss={() => notify('')} duration={4500} action={{ label: 'Dismiss', onPress: () => notify('') }} style={{ marginBottom: 100, backgroundColor: colors.text }}>{notice}</Snackbar></>;
}
export default function RootLayout() {
  const [loaded] = useFonts({ Inter: Inter_400Regular, InterSemiBold: Inter_600SemiBold });
  const [headingsLoaded] = useFonts({ SoraSemiBold: soraFontSource });
  if (!loaded || !headingsLoaded) return <SafeAreaProvider style={{ backgroundColor: colors.background }}><SkeletonScreen /></SafeAreaProvider>;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro resolves bundled image assets through static require().
  return <SafeAreaProvider style={{ backgroundColor: colors.background }}><PaperProvider theme={createTheme(loaded, headingsLoaded)}><StatusBar style="dark" backgroundColor={colors.background} /><ImageBackground source={require('../assets/market-texture.png')} resizeMode="cover" style={{ flex: 1 }} imageStyle={{ opacity: 0.18 }}><View style={{ flex: 1, width: '100%', maxWidth: tokens.contentWidth, alignSelf: 'center', backgroundColor: 'rgba(244, 247, 245, 0.9)' }}><AuthProvider><ShopProvider><Navigator /></ShopProvider></AuthProvider></View></ImageBackground></PaperProvider></SafeAreaProvider>;
}
