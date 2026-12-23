import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { Text } from 'react-native-paper';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShop } from '../state/ShopProvider';
import { IconTap, StockMateButton } from '../components/stockmate/ui';
import { useMarket } from '../components/stockmate/bento';
import { useColors } from '../theme/ThemeProvider';

const barcodeTypes = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'code93', 'qr'] as const;

/**
 * Barcode scanner. Two modes:
 * - `sale`: a scan finds the product with that barcode (SKU) and adds one to the
 *   ticket — the camera stays open for the next item.
 * - `sku`: a scan fills the product form's barcode field and returns to it.
 * Scanning runs on-device via the camera; a physical USB/Bluetooth scanner also
 * works everywhere by typing into the search/SKU fields.
 */
export default function Scan() {
  const { mode = 'sale' } = useLocalSearchParams<{ mode?: string }>();
  const { db, cart, setCart, notify, setScannedCode } = useShop();
  const colors = useColors();
  const market = useMarket();
  const [permission, requestPermission] = useCameraPermissions();
  const [feedback, setFeedback] = useState('');
  const recent = useRef(new Map<string, number>());

  function close() { if (router.canGoBack()) router.back(); else router.replace('/inventory'); }

  function onScanned({ data }: { data: string }) {
    const code = data.trim();
    const now = Date.now();
    // Ignore the same code for 2s — camera callbacks fire continuously.
    if (now - (recent.current.get(code) ?? 0) < 2000) return;
    recent.current.set(code, now);
    if (mode === 'sku') { setScannedCode(code); close(); return; }
    const product = db.products.find(p => p.sku.trim().toLowerCase() === code.toLowerCase());
    if (!product) { setFeedback(`No product has barcode ${code}`); return; }
    if ((cart[product.id] ?? 0) >= product.quantity) { setFeedback(`${product.name}: no more in stock`); return; }
    setCart(current => ({ ...current, [product.id]: (current[product.id] ?? 0) + 1 }));
    setFeedback(`${product.name} added to the ticket`);
    notify(`${product.name} added to the ticket.`);
  }

  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: '#000' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
      <IconTap name="x" label="Close scanner" onPress={close} />
      <Text style={[market.heading, { color: '#FFF' }]}>{mode === 'sku' ? 'Scan a barcode' : 'Scan to add to ticket'}</Text>
      <View style={{ width: 48 }} />
    </View>
    {Platform.OS === 'web' ? (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 }}>
        <Text style={{ color: '#FFF', textAlign: 'center' }}>Barcode scanning needs the Android or iOS app. A physical barcode scanner works everywhere — it types into the search and SKU fields like a keyboard.</Text>
        <StockMateButton mode="outlined" onPress={close}>Go back</StockMateButton>
      </View>
    ) : !permission?.granted ? (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 }}>
        <Text style={{ color: '#FFF', textAlign: 'center' }}>{permission && !permission.canAskAgain ? 'Camera access is blocked. Allow it for StockMate in your device settings.' : 'StockMate needs the camera to scan barcodes. Nothing is uploaded.'}</Text>
        <StockMateButton icon="camera" onPress={() => void requestPermission()}>Allow camera</StockMateButton>
        <StockMateButton mode="text" onPress={close}>Go back</StockMateButton>
      </View>
    ) : (
      <View style={{ flex: 1 }}>
        <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: [...barcodeTypes] }} onBarcodeScanned={onScanned} />
        <View accessible={false} style={{ position: 'absolute', top: '28%', alignSelf: 'center', width: 240, height: 160, borderRadius: 20, borderWidth: 3, borderColor: colors.accent }} />
        <View style={{ position: 'absolute', bottom: 24, left: 20, right: 20, alignItems: 'center', gap: 10 }}>
          {!!feedback && <View style={{ backgroundColor: colors.raised, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10 }}><Text style={[market.label, { color: colors.text }]}>{feedback}</Text></View>}
          <Text style={{ color: '#FFF', textAlign: 'center' }}>{mode === 'sku' ? 'Point at the product barcode.' : 'Point at a product barcode — each scan adds one to the ticket.'}</Text>
        </View>
      </View>
    )}
  </SafeAreaView>;
}
