import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useShop } from '../../../state/ShopProvider';
import { Card, ConfirmDialog, Heading, Screen, StockMateButton, ErrorMessage } from '../../../components/stockmate/ui';
import { StockStatusBadge } from '../../../components/stockmate/rows';
import { useColors, useCommon } from '../../../theme/ThemeProvider';
import { dateTime, money } from '../../../services/calculations';
import { deleteProduct } from '../../../services/inventory';
import { deleteProductPhoto } from '../../../services/photos';
export default function ProductDetails() {
  const colors = useColors(); const styles = useCommon();
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const { db, setCart, setPayment, transact, notify } = useShop();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const product = db.products.find(p => p.id === productId);
  async function remove() {
    if (!product) return;
    setBusy(true); setError('');
    try {
      await transact(current => ({ db: deleteProduct(current, product.id), result: null }));
      deleteProductPhoto(product.imageUri);
      notify('Product deleted.');
      setConfirmDelete(false);
      router.dismissTo('/inventory');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not delete this product.'); setConfirmDelete(false); }
    finally { setBusy(false); }
  }
  if (!product) return <Screen title="Product not found" back><ErrorMessage message="This product is not in your local inventory." /></Screen>;
  const movements = db.movements.filter(m => m.productId === productId).slice().reverse();
  const details = [ ['Selling price', money(product.price)], ['Purchase cost / unit', product.cost === null ? 'Not recorded' : money(product.cost)], ['Category', product.category], ['SKU / barcode', product.sku || 'Not recorded'], ['Low-stock threshold', `${product.threshold} units`] ];
  return <Screen title={product.name} subtitle={product.category} back>
    {!!product.imageUri && <Image source={{ uri: product.imageUri }} accessibilityLabel={`Photo of ${product.name}`} style={{ width: '100%', height: 200, borderRadius: 24, backgroundColor: colors.soft }} />}
    <View style={{ backgroundColor: colors.hero, borderRadius: 28, padding: 22, gap: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}><View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -44, top: -48, width: 160, height: 160, borderRadius: 100, borderWidth: 26, borderColor: colors.accent, opacity: 0.16 }} /><Text variant="bodyLarge" style={{ color: colors.heroMuted }}>On your shelves</Text><Text variant="displaySmall" style={[styles.money, { color: colors.onHero }]}>{product.quantity} <Text variant="bodyLarge" style={{ color: colors.heroMuted }}>units</Text></Text><StockStatusBadge product={product} /></View>
    <View style={styles.wrap}><View style={{ flex: 1, minWidth: 150 }}><StockMateButton icon="download" onPress={() => router.push({ pathname: '/inventory/receive', params: { productId } })}>Receive stock</StockMateButton></View><View style={{ flex: 1, minWidth: 150 }}><StockMateButton icon="shopping-bag" disabled={product.quantity === 0} onPress={() => { setCart({ [product.id]: 1 }); setPayment('Cash'); router.push('/sales/new'); }}>Record sale</StockMateButton></View><View style={{ flex: 1, minWidth: 150 }}><StockMateButton mode="outlined" icon="sliders-horizontal" onPress={() => router.push(`/inventory/${productId}/adjust`)}>Adjust stock</StockMateButton></View><View style={{ flex: 1, minWidth: 150 }}><StockMateButton mode="outlined" icon="pencil" onPress={() => router.push(`/inventory/${productId}/edit`)}>Edit product</StockMateButton></View></View>
    <Heading>Product details</Heading><Card>{details.map(([label, value]) => <View key={label} style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}><Text variant="bodyMedium" style={styles.muted}>{label}</Text><Text variant="bodyLarge" style={styles.money}>{value}</Text></View>)}</Card>
    <Heading>Stock history</Heading><Card>{movements.map((m, i) => <View key={m.id} style={{ gap: 8 }}><View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}><Text variant="titleMedium">{m.reason}</Text><Text variant="titleMedium" style={[styles.money, { color: m.delta < 0 ? colors.error : colors.success }]}>{m.delta > 0 ? '+' : ''}{m.delta} units</Text></View><Text variant="bodyMedium" style={styles.muted}>{dateTime(m.timestamp)} · {m.resultingQuantity} units after</Text>{!!m.note && <Text variant="bodyMedium">{m.note}</Text>}{m.saleId && <StockMateButton mode="text" icon="file-text" onPress={() => router.push(`/sales/${m.saleId}`)}>View receipt</StockMateButton>}{i < movements.length - 1 && <View style={[styles.divider, { marginVertical: 8 }]} />}</View>)}{!movements.length && <Text>No stock changes recorded yet.</Text>}</Card>
    <ErrorMessage message={error} />
    <StockMateButton mode="text" icon="x" onPress={() => setConfirmDelete(true)}>Delete product</StockMateButton>
    <ConfirmDialog visible={confirmDelete} title="Delete this product?" onCancel={() => setConfirmDelete(false)} onConfirm={() => void remove()} busy={busy} confirmLabel="Delete product">
      <Text variant="bodyLarge">This removes <Text style={{ fontWeight: '700' }}>{product.name}</Text> and its stock history.</Text>
      <Text variant="bodyMedium" style={{ color: colors.muted }}>Products on past receipts cannot be deleted — receipts must stay complete.</Text>
    </ConfirmDialog>
  </Screen>;
}
