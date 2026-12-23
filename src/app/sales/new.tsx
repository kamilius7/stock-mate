import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useShop } from '../../state/ShopProvider';
import { ConfirmDialog, EmptyState, ErrorMessage, Icon, IconTap, QuantityControls, Search, StockMateButton } from '../../components/stockmate/ui';
import { cartLines, money, subtotal } from '../../services/calculations';
import { categoryColors, fontFamilies } from '../../theme/stockmateTheme';
import { useColors } from '../../theme/ThemeProvider';
import { Chip, Pill, useMarket } from '../../components/stockmate/bento';
import { Reveal, Tap } from '../../components/stockmate/motion';
import type { SaleLine } from '../../types/models';
export default function NewSale() {
  const { db, cart, setCart } = useShop();
  const colors = useColors();
  const market = useMarket();
  const [query, setQuery] = useState(''); const [cancel, setCancel] = useState(false);
  const products = db.products.filter(p => `${p.name} ${p.sku}`.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = db.products.filter(p => (cart[p.id] ?? 0) > 0);
  const { height, width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  let lines: SaleLine[] = []; let error = '';
  try { lines = cartLines(db.products, cart); subtotal(lines); } catch (e) { error = e instanceof Error ? e.message : 'Please check the sale quantities.'; }
  function update(id: string, quantity: number) {
    const p = db.products.find(p => p.id === id); if (!p || quantity > p.quantity) return;
    setCart(current => { const next = { ...current }; if (quantity <= 0) delete next[id]; else next[id] = quantity; return next; });
  }
  function leave() { setCart({}); setCancel(false); if (router.canGoBack()) router.back(); else router.replace('/sales'); }
  const single = width < 340 || fontScale > 1.4;
  return <SafeAreaView edges={['top', 'left', 'right']} style={market.screen}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[market.content, market.body, { paddingTop: 12, paddingBottom: 20 }]}>
      <View style={market.section}><View style={[market.row, { flex: 1 }]}><IconTap name="arrow-left" label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} /><Text accessibilityRole="header" style={[market.title, { flex: 1, fontSize: 26 }]}>New sale</Text></View>{db.demo && <Pill tone="info" label="Demo data" />}<IconTap name="scan-barcode" label="Scan a barcode to add it to the ticket" onPress={() => router.push('/scan?mode=sale')} /></View>
      <Search value={query} onChangeText={setQuery} placeholder="Search a product" />
      <View style={market.section}><Text style={market.label}>All products</Text></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{products.map((p, i) => {
        const tone = categoryColors[p.category] ?? colors.text;
        const quantity = cart[p.id] ?? 0;
        const blocked = p.quantity === 0 || quantity > 0;
        return <Reveal key={p.id} index={i} style={{ width: single ? '100%' : '48%', flexGrow: 1, maxWidth: single ? '100%' : '49%' }}>
          <Tap onPress={() => update(p.id, 1)} disabled={blocked} accessibilityRole="button" accessibilityLabel={`${p.name}, ${money(p.price)}, ${p.quantity} available. ${quantity ? `In cart: ${quantity}. Adjust in ticket below.` : p.quantity === 0 ? 'Out of stock' : 'Add to sale'}`} accessibilityState={{ disabled: blocked }} style={{ borderRadius: 22, borderWidth: quantity ? 2 : 1, borderColor: quantity ? colors.accent : colors.border, backgroundColor: colors.surface, padding: quantity ? 9 : 10, gap: 8, opacity: p.quantity === 0 ? 0.6 : 1 }}>
            <View style={{ backgroundColor: `${tone}${quantity ? '' : 'DD'}`, borderRadius: 14, minHeight: 72, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>{p.imageUri ? <Image source={{ uri: p.imageUri }} accessibilityElementsHidden style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : <Text style={{ fontFamily: fontFamilies.heading, fontSize: 32, lineHeight: 42, color: '#FFFFFF' }}>{p.name.charAt(0).toUpperCase()}</Text>}{quantity > 0 && <View style={{ position: 'absolute', top: 6, right: 6, minWidth: 24, alignItems: 'center', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 12, backgroundColor: colors.accent }}><Text style={[market.small, market.number, { color: colors.onAccent }]}>{quantity}</Text></View>}</View>
            <View style={{ paddingHorizontal: 4, gap: 2 }}>
              <Text style={[market.label, { fontFamily: fontFamilies.number }]} numberOfLines={2}>{p.name}</Text><Text style={[market.label, market.number, { color: colors.text }]}>{money(p.price)}</Text><Text style={market.small}>{p.category} · {p.quantity} available</Text>
              <Text style={[market.small, market.number, { color: p.quantity === 0 ? colors.alert : quantity ? colors.success : colors.text, paddingTop: 2 }]}>{p.quantity === 0 ? 'Out of stock' : quantity ? 'In cart · Adjust below' : '+ Add to sale'}</Text>
            </View>
          </Tap></Reveal>;
      })}</View>
      {!products.length && <EmptyState kind="inventory" title="No products found" message={db.products.length ? 'Try a different name or SKU.' : 'Add a product before recording your first sale.'} action={db.products.length ? 'Clear search' : 'Add product'} onPress={db.products.length ? () => setQuery('') : () => router.push('/inventory/new')} />}
    </ScrollView>
    <View style={[market.content, { backgroundColor: colors.raised, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.border, maxHeight: height * 0.48, boxShadow: '0px -8px 24px rgba(0,0,0,0.10)' }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: Math.max(16, insets.bottom), gap: 12 }}>
        <View style={market.section}><View style={market.row}><Icon name="receipt-text" size={18} /><Text style={market.heading}>Ticket</Text></View><Text style={market.small}>{selected.reduce((n, p) => n + cart[p.id], 0)} items</Text></View>
        {selected.length ? selected.map(p => <View key={p.id} style={{ borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 12, gap: 8 }}><View style={market.section}><Text style={[market.label, { flex: 1 }]}>{cart[p.id]} × {p.name}</Text><Text style={[market.label, market.number]}>{money(p.price * cart[p.id])}</Text></View><View style={[market.section, { gap: 4 }]}><QuantityControls name={p.name} quantity={cart[p.id]} max={p.quantity} onDecrease={() => update(p.id, cart[p.id] - 1)} onIncrease={() => update(p.id, cart[p.id] + 1)} /><Chip label="Remove" icon="x" onPress={() => update(p.id, 0)} /></View></View>) : <Text style={market.small}>Your ticket is ready. Add a product above to begin.</Text>}
        <ErrorMessage message={error} /><View style={market.section}><Text style={market.label}>Total</Text><Text style={[market.number, { color: colors.text, fontSize: 26, lineHeight: 34 }]}>{error ? 'Check cart' : money(subtotal(lines))}</Text></View>
        <StockMateButton icon="arrow-right" disabled={!lines.length || !!error} onPress={() => router.push('/sales/review')}>Review sale</StockMateButton>
        <StockMateButton mode="text" onPress={() => selected.length ? setCancel(true) : leave()}>Cancel sale</StockMateButton>
      </ScrollView>
    </View>
    <ConfirmDialog visible={cancel} title="Discard this sale?" onCancel={() => setCancel(false)} onConfirm={leave} confirmLabel="Discard sale"><Text>This clears the cart.</Text></ConfirmDialog>
  </KeyboardAvoidingView></SafeAreaView>;
}
