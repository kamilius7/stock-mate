import React from 'react';
import { Image, View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import type { Product, Sale } from '../../types/models';
import { categoryColors, fontFamilies } from '../../theme/stockmateTheme';
import { useColors } from '../../theme/ThemeProvider';
import { dateTime, money, stockStatus, timeOnly } from '../../services/calculations';
import { Icon, IconBadge, type IconName } from './ui';
import { Pill, ProgressBar, useMarket } from './bento';
import { Tap } from './motion';

export function StockStatusBadge({ product }: { product: Product }) {
  const status = stockStatus(product);
  const out = product.quantity === 0; const low = status === 'Low stock';
  return <Pill label={status} tone={out || low ? 'warning' : 'success'} icon={out ? 'circle-x' : low ? 'circle-alert' : 'circle-check'} />;
}
const categoryIcons: Record<string, IconName> = { Pantry: 'package', Dairy: 'droplet', Drinks: 'coffee', Household: 'box' };
export function ProductRow({ product, compact = false }: { product: Product; compact?: boolean }) {
  const colors = useColors();
  const market = useMarket();
  const tone = categoryColors[product.category] ?? colors.text;
  const ratio = Math.min(1, product.quantity / Math.max(1, product.threshold * 3));
  const warning = stockStatus(product) !== 'In stock';
  return <Tap accessibilityRole="button" accessibilityLabel={`${product.name}, ${money(product.price)}, ${product.quantity} units, ${stockStatus(product)}. Open product details.`} onPress={() => router.push(`/inventory/${product.id}`)} scaleTo={0.98} style={{ backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 12 }}>
    <View style={market.row}>
      {product.imageUri ? <Image source={{ uri: product.imageUri }} accessibilityElementsHidden style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: colors.soft }} /> : <IconBadge name={categoryIcons[product.category] ?? 'package'} size={46} color={tone} bg={`${tone}22`} />}
      <View style={{ flex: 1, minWidth: 0 }}><Text style={[market.label, { fontFamily: fontFamilies.number, fontSize: 15 }]}>{product.name}</Text><Text style={market.small}>{compact ? `${product.quantity} units remaining` : `${money(product.price)} · ${product.category}`}</Text></View>
      {!compact ? <View style={{ alignItems: 'flex-end' }}><Text style={[market.label, market.number, { fontSize: 17 }]}>{product.quantity}</Text><Text style={market.small}>in stock</Text></View> : <Icon name="chevron-right" size={18} color={colors.muted} />}
    </View>
    <View style={[market.row, { gap: 12 }]}>{!compact && <ProgressBar ratio={ratio} color={warning ? colors.alert : colors.success} />}<StockStatusBadge product={product} /></View>
  </Tap>;
}
export function SaleRow({ sale, today = false }: { sale: Sale; today?: boolean }) {
  const colors = useColors();
  const market = useMarket();
  const items = sale.lines.reduce((sum, l) => sum + l.quantity, 0);
  return <Tap onPress={() => router.push(`/sales/${sale.id}`)} accessibilityRole="button" accessibilityLabel={`Receipt ${sale.receiptNumber}, ${dateTime(sale.timestamp)}, ${items} items, ${sale.paymentMethod}, ${money(sale.total)}. Open receipt.`} scaleTo={0.98} style={{ backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <IconBadge name="receipt-text" size={46} />
    <View style={{ flex: 1, minWidth: 0 }}><Text style={[market.label, market.number, { fontSize: 15 }]}>{sale.receiptNumber}</Text><Text style={market.small}>{today ? timeOnly(sale.timestamp) : dateTime(sale.timestamp)} · {items} {items === 1 ? 'item' : 'items'} · {sale.paymentMethod}</Text></View>
    <Text style={[market.label, market.number, { fontSize: 15 }]}>{money(sale.total)}</Text>
  </Tap>;
}
