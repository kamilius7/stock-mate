import React, { useMemo, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useShop } from '../state/ShopProvider';
import { EmptyState, ErrorMessage, IconBadge, Screen, StockMateButton } from '../components/stockmate/ui';
import { Chip, Tile, useMarket } from '../components/stockmate/bento';
import { filterSales, money, needsRestocking, summary } from '../services/calculations';
import { downloadReport } from '../services/reportFile';
import { useColors } from '../theme/ThemeProvider';

const periods = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: '7 days' },
  { value: 'month', label: '30 days' },
  { value: 'all', label: 'All time' },
];

/** Sales, stock and performance summaries over a chosen period. Read-only; computed from the local snapshot. */
export default function Reports() {
  const { db, notify } = useShop();
  const colors = useColors();
  const market = useMarket();
  const [period, setPeriod] = useState('week');
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState<'' | 'csv' | 'xlsx'>('');
  const periodLabel = periods.find(p => p.value === period)?.label ?? period;
  const sales = useMemo(() => filterSales(db.sales, period), [db.sales, period]);
  const totals = useMemo(() => summary(sales), [sales]);
  const top = useMemo(() => {
    const byProduct = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const sale of sales) for (const line of sale.lines) {
      const row = byProduct.get(line.productId) ?? { name: line.name, quantity: 0, revenue: 0 };
      row.quantity += line.quantity;
      row.revenue += line.lineTotal;
      byProduct.set(line.productId, row);
    }
    return [...byProduct.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, 5);
  }, [sales]);
  const units = db.products.reduce((n, p) => n + p.quantity, 0);
  const stockValue = db.products.reduce((sum, p) => sum + (p.cost ?? 0) * p.quantity, 0);
  const costsMissing = db.products.some(p => p.cost === null);
  const low = db.products.filter(needsRestocking).length;
  const out = db.products.filter(p => p.quantity === 0).length;
  const averageSale = totals.count ? Math.round(totals.revenue / totals.count) : 0;

  async function download(format: 'csv' | 'xlsx') {
    setDownloading(format); setError('');
    try { notify(await downloadReport(db, sales, periodLabel, format)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not create the report file.'); }
    finally { setDownloading(''); }
  }
  async function shareReport() {
    const lines = [
      `StockMate report — ${db.shop.name}`, periodLabel, '',
      `Revenue: ${money(totals.revenue)}`, `Sales: ${totals.count} · Items sold: ${totals.items}`,
      `Estimated gross profit: ${totals.profit === null ? 'Incomplete (missing purchase costs)' : money(totals.profit)}`,
      `Average sale: ${money(averageSale)}`, '',
      `Stock: ${db.products.length} products · ${units} units on hand`,
      `Stock value at cost: ${costsMissing ? `${money(stockValue)} (some costs missing)` : money(stockValue)}`,
      `Low stock: ${low} · Out of stock: ${out}`,
    ];
    try { await Share.share({ message: lines.join('\n'), title: `StockMate report — ${periodLabel}` }); } catch { setError('The report could not be shared. Please try again.'); }
  }

  return <Screen title="Reports" back>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {periods.map(p => <Chip key={p.value} radio label={p.label} active={period === p.value} onPress={() => setPeriod(p.value)} />)}
    </View>

    <Tile tone="hero" style={{ gap: 6, padding: 22 }}>
      <Text style={[market.label, { color: colors.heroMuted }]}>Revenue · {periodLabel}</Text>
      <Text style={[market.number, { color: colors.onHero, fontSize: 40, lineHeight: 50, letterSpacing: -1 }]}>{money(totals.revenue)}</Text>
      <Text style={[market.small, { color: colors.heroMuted }]}>{totals.count} {totals.count === 1 ? 'sale' : 'sales'} · {totals.items} items sold</Text>
    </Tile>

    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Tile style={{ flex: 1, gap: 6 }}>
        <IconBadge name="chart-pie" size={38} />
        <Text style={market.small}>Estimated gross profit</Text>
        <Text style={[market.number, { fontSize: totals.profit === null ? 18 : 22, lineHeight: 30 }]}>{totals.profit === null ? 'Incomplete' : money(totals.profit)}</Text>
        <Text style={market.small}>{totals.profit === null ? 'Purchase costs are missing for some sold items.' : 'Before shop expenses'}</Text>
      </Tile>
      <Tile style={{ flex: 1, gap: 6 }}>
        <IconBadge name="receipt" size={38} />
        <Text style={market.small}>Average sale</Text>
        <Text style={[market.number, { fontSize: 22, lineHeight: 30 }]}>{money(averageSale)}</Text>
        <Text style={market.small}>{periodLabel}</Text>
      </Tile>
    </View>

    <Tile style={{ gap: 10 }}>
      <View style={market.row}><IconBadge name="trending-up" size={38} /><Text style={[market.label, market.number, { flex: 1 }]}>Top sellers · {periodLabel}</Text></View>
      {top.length === 0 ? <Text style={market.small}>No sales in this period.</Text> : top.map((t, i) => <View key={t.name} style={market.row}>
        <Text style={[market.small, { width: 22, color: colors.muted }]}>{i + 1}</Text>
        <View style={{ flex: 1, minWidth: 0 }}><Text style={[market.label, market.number]} numberOfLines={1}>{t.name}</Text><Text style={market.small}>{t.quantity} sold</Text></View>
        <Text style={[market.label, market.number]}>{money(t.revenue)}</Text>
      </View>)}
    </Tile>

    <Tile style={{ gap: 10 }}>
      <View style={market.row}><IconBadge name="package" size={38} /><Text style={[market.label, market.number, { flex: 1 }]}>Stock position</Text></View>
      <View style={market.row}><Text style={market.small}>Products</Text><Text style={[market.label, market.number]}>{db.products.length}</Text></View>
      <View style={market.row}><Text style={market.small}>Units on hand</Text><Text style={[market.label, market.number]}>{units}</Text></View>
      <View style={market.row}><Text style={market.small}>Stock value at cost</Text><Text style={[market.label, market.number]}>{money(stockValue)}{costsMissing ? ' ·' : ''}</Text></View>
      {costsMissing && <Text style={market.small}>· Some purchase costs are missing — the value only counts items with a known cost.</Text>}
      <View style={market.row}><Text style={market.small}>Low stock</Text><Text style={[market.label, market.number, { color: low ? colors.alert : colors.text }]}>{low}</Text></View>
      <View style={market.row}><Text style={market.small}>Out of stock</Text><Text style={[market.label, market.number, { color: out ? colors.alert : colors.text }]}>{out}</Text></View>
    </Tile>

    {db.products.length === 0 && <EmptyState kind="inventory" title="Nothing to report yet" message="Add products and record sales to see reports." />}
    <ErrorMessage message={error} />
    <View style={{ gap: 10 }}>
      <Text style={market.small}>Download · {periodLabel}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><StockMateButton mode="outlined" icon="file-text" loading={downloading === 'csv'} disabled={downloading === 'xlsx'} onPress={() => void download('csv')}>CSV</StockMateButton></View>
        <View style={{ flex: 1 }}><StockMateButton mode="outlined" icon="download" loading={downloading === 'xlsx'} disabled={downloading === 'csv'} onPress={() => void download('xlsx')}>Excel</StockMateButton></View>
      </View>
      <Text style={[market.small, { color: colors.muted }]}>CSV: every sold line in the period. Excel: Summary, Sales and Stock sheets.</Text>
    </View>
    {Platform.OS !== 'web' && <StockMateButton mode="outlined" icon="share-2" onPress={() => void shareReport()}>Share this report</StockMateButton>}
  </Screen>;
}
