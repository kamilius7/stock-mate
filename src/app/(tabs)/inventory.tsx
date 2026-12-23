import React from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import { useShop } from '../../state/ShopProvider';
import { EmptyState, Search } from '../../components/stockmate/ui';
import { Chip, RoundAction, TabScreen, ThemeToggle, useMarket } from '../../components/stockmate/bento';
import { ProductRow } from '../../components/stockmate/rows';

export default function Inventory() {
  const { db, search, setSearch, filter, setFilter, refresh } = useShop();
  const market = useMarket();
  const query = search.trim().toLowerCase();
  const products = db.products.filter(p => (!query || `${p.name} ${p.sku}`.toLowerCase().includes(query)) && (filter === 'all' || (filter === 'out' ? p.quantity === 0 : p.quantity <= p.threshold))).sort((a, b) => a.name.localeCompare(b.name));
  return <TabScreen keyboard title="Stock" eyebrow={`${db.products.length} products · ${db.demo ? 'Demo inventory' : 'Saved on this device'}`} right={<><ThemeToggle /><RoundAction icon="plus" label="Add product" onPress={() => router.push('/inventory/new')} /></>} onRefresh={refresh}>
    <Search value={search} onChangeText={setSearch} placeholder="Search a product" />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{([{ value: 'all', label: 'All', icon: 'layout-grid' }, { value: 'low', label: 'Low stock', icon: 'circle-alert' }, { value: 'out', label: 'Out of stock', icon: 'circle-x' }] as const).map(option => <Chip key={option.value} radio label={option.label} icon={option.icon} active={filter === option.value} onPress={() => setFilter(option.value)} />)}</View>
    <Text style={market.small}>{products.length} {products.length === 1 ? 'product' : 'products'}{filter === 'low' ? ' needing attention (including out of stock)' : ''}</Text>
    <View style={{ gap: 8 }}>{products.map(p => <ProductRow key={p.id} product={p} />)}{!products.length && <EmptyState kind="inventory" title={db.products.length ? 'No matching products' : 'Make room for your first product'} message={db.products.length ? 'Try another name or SKU, or change the stock filter.' : 'Add a product to start keeping track of your shelves.'} action={db.products.length ? 'Clear filters' : 'Add product'} onPress={db.products.length ? () => { setSearch(''); setFilter('all'); } : () => router.push('/inventory/new')} />}</View>
  </TabScreen>;
}
