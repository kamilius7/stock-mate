import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useShop } from '../../state/ShopProvider';
import { useColors } from '../../theme/ThemeProvider';
import { EmptyState, IconBadge } from '../../components/stockmate/ui';
import { filterSales, money, summary } from '../../services/calculations';
import { Chip, SectionTitle, ThemeToggle, TabScreen, Tile, useMarket } from '../../components/stockmate/bento';
import { SaleRow } from '../../components/stockmate/rows';

export default function Sales() {
  const { db, setCart, setPayment, refresh } = useShop();
  const colors = useColors();
  const market = useMarket();
  const [period, setPeriod] = useState('today');
  const sales = filterSales(db.sales, period);
  const totals = summary(sales);
  function start() { setCart({}); setPayment('Cash'); router.push('/sales/new'); }
  return <TabScreen title="Sales" eyebrow={`${db.demo ? 'Demo sales · ' : ''}Saved on this device`} right={<ThemeToggle />} onRefresh={refresh}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[{ value: 'today', label: 'Today' }, { value: 'week', label: 'Last 7 days' }, { value: 'all', label: 'All time' }].map(option => <Chip key={option.value} radio label={option.label} active={period === option.value} onPress={() => setPeriod(option.value)} />)}</View>
    <Tile tone="hero" style={{ gap: 6, padding: 22 }}>
      <View pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -44, top: -48, width: 160, height: 160, borderRadius: 100, borderWidth: 26, borderColor: colors.accent, opacity: 0.16 }} />
      <Text style={[market.label, { color: colors.heroMuted }]}>{period === 'today' ? 'Sales revenue today' : period === 'week' ? 'Sales revenue · Last 7 days' : 'Sales revenue · All time'}</Text>
      <Text style={[market.number, { color: colors.onHero, fontSize: 40, lineHeight: 50, letterSpacing: -1 }]}>{money(totals.revenue)}</Text>
      <Text style={[market.small, { color: colors.heroMuted }]}>Every sale, accounted for.</Text>
    </Tile>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Tile style={{ flex: 1 }}><IconBadge name="shopping-bag" size={38} /><Text style={market.small}>{period === 'today' ? 'Sales today' : 'Recorded sales'}</Text><Text style={[market.number, { fontSize: 28, lineHeight: 34 }]}>{totals.count}</Text><Text style={market.small}>{totals.items} items sold</Text></Tile>
      <Tile style={{ flex: 1 }}><IconBadge name="chart-pie" size={38} /><Text style={market.small}>Estimated gross profit</Text><Text style={[market.number, { fontSize: totals.profit === null ? 18 : 22, lineHeight: 34 }]}>{totals.profit === null ? 'Incomplete' : money(totals.profit)}</Text><Text style={market.small}>Before shop expenses</Text></Tile>
    </View>
    {totals.incomplete && <Tile tone="warning"><View style={market.row}><IconBadge name="triangle-alert" size={32} bg={colors.surface} color={colors.alert} /><Text style={[market.label, market.number, { color: colors.alert, flex: 1 }]}>Gross profit is incomplete</Text></View><Text style={[market.small, { color: colors.alert }]}>Purchase costs are missing for some sold items. We won’t guess. Adding costs now won’t change past receipts.</Text></Tile>}
    <SectionTitle title="Receipts" trailing={<Text style={market.small}>{sales.length} {sales.length === 1 ? 'receipt' : 'receipts'}</Text>} />
    <View style={{ gap: 8 }}>{sales.map(s => <SaleRow key={s.id} sale={s} today={period === 'today'} />)}{!sales.length && <EmptyState kind="sales" title="No sales in this period" message="Choose another period or record your next sale." action="Record sale" onPress={start} />}</View>
  </TabScreen>;
}
