import React from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useShop } from '../../state/ShopProvider';
import { useColors } from '../../theme/ThemeProvider';
import { EmptyState, Icon, IconBadge, Info } from '../../components/stockmate/ui';
import { filterSales, money, needsRestocking, summary } from '../../services/calculations';
import { Chip, SectionTitle, Tile, ThemeToggle, TabScreen, useMarket } from '../../components/stockmate/bento';
import { ProductRow, SaleRow } from '../../components/stockmate/rows';

export default function Home() {
  const { db, setFilter, setSearch, setCart, setPayment, refresh } = useShop();
  const colors = useColors();
  const market = useMarket();
  const low = db.products.filter(needsRestocking).sort((a, b) => a.quantity - b.quantity);
  const today = filterSales(db.sales, 'today');
  const totals = summary(today);
  const peak = Math.max(...today.map(s => s.total), 1);
  function newSale() { setCart({}); setPayment('Cash'); router.push('/sales/new'); }
  function restocking() { setFilter('low'); setSearch(''); router.navigate('/inventory'); }
  const bars = today.slice(0, 12).reverse();
  return <TabScreen title={db.shop.name} eyebrow={`${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · ${db.demo ? 'Demo data' : 'Saved on this device'}`} right={<ThemeToggle />} onRefresh={refresh}>
    <Tile tone="hero" style={{ gap: 14, padding: 22 }}>
      <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -44, top: -48, width: 160, height: 160, borderRadius: 100, borderWidth: 26, borderColor: colors.accent, opacity: 0.16 }} />
      <View style={market.row}><IconBadge name="trending-up" size={32} bg="rgba(255,255,255,0.12)" color={colors.onHero} /><Text style={[market.label, { color: colors.heroMuted }]}>Today’s sales</Text></View>
      <View style={{ gap: 2 }}><Text style={[market.number, { color: colors.onHero, fontSize: 40, lineHeight: 50, letterSpacing: -1 }]}>{money(totals.revenue)}</Text><Text style={[market.small, { color: colors.heroMuted }]}>{totals.count} {totals.count === 1 ? 'sale' : 'sales'} · {totals.items} items sold</Text></View>
      {!!bars.length && <View accessible={false} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 44 }}>{bars.map((s, i) => <View key={s.id} style={{ flex: 1, height: Math.max(6, s.total / peak * 44), backgroundColor: colors.heroBar, opacity: i === bars.length - 1 ? 1 : 0.4, borderRadius: 4 }} />)}</View>}
    </Tile>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Tile style={{ flex: 1 }}><IconBadge name="chart-pie" size={38} /><Text style={market.small}>Estimated gross profit</Text><Text style={[market.number, { fontSize: totals.profit === null ? 18 : 22, lineHeight: 30, color: colors.text }]}>{totals.profit === null ? 'Incomplete' : money(totals.profit)}</Text><Text style={market.small}>Before shop expenses</Text></Tile>
      <Tile tone={low.length ? 'warning' : 'sage'} onPress={restocking} label={`${low.length} products running low. View them.`} style={{ flex: 1 }}><IconBadge name={low.length ? 'circle-alert' : 'circle-check'} size={38} bg={colors.surface} color={low.length ? colors.alert : colors.success} /><Text style={market.small}>Running low</Text><Text style={[market.number, { fontSize: 28, lineHeight: 34, color: low.length ? colors.alert : colors.success }]}>{low.length}</Text><Text style={market.small}>{low.length ? 'Tap to review' : 'Shelves look good'}</Text></Tile>
    </View>
    {totals.incomplete && <Info warning>Purchase costs are missing for some sold items. Gross profit is incomplete.</Info>}
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Tile tone="soft" onPress={() => router.push('/inventory/receive')} label="Receive stock" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, minHeight: 64 }}><Icon name="download" size={20} /><Text style={[market.label, market.number, { flex: 1 }]}>Receive stock</Text></Tile>
      <Tile tone="soft" onPress={() => router.push('/inventory/new')} label="Add product" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, minHeight: 64 }}><Icon name="plus" size={20} /><Text style={[market.label, market.number, { flex: 1 }]}>Add product</Text></Tile>
    </View>
    <SectionTitle title="Running low" trailing={<Chip label={`View all · ${low.length}`} onPress={restocking} />} />
    <View style={{ gap: 8 }}>{low.length ? low.slice(0, 3).map(p => <ProductRow key={p.id} product={p} compact />) : <EmptyState kind="inventory" title="Your shelves are looking good" message="No products are below their stock alert threshold." action="View inventory" onPress={() => router.navigate('/inventory')} />}</View>
    <SectionTitle title="Recent sales" trailing={<Chip label="View all" onPress={() => router.navigate('/sales')} />} />
    <View style={{ gap: 8 }}>{db.sales.length ? db.sales.slice(0, 3).map(s => <SaleRow key={s.id} sale={s} today />) : <EmptyState kind="sales" title="Your first sale starts here" message="Record a sale and its receipt will appear here." action="Record sale" onPress={newSale} />}</View>
  </TabScreen>;
}
