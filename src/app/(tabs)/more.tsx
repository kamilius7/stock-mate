import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useShop } from '../../state/ShopProvider';
import { useAppTheme, type ThemeMode } from '../../theme/ThemeProvider';
import { BrandMark, ConfirmDialog, Icon, IconBadge, type IconName } from '../../components/stockmate/ui';
import { Chip, Pill, SectionTitle, TabScreen, Tile, useMarket } from '../../components/stockmate/bento';

const themeOptions: { value: ThemeMode; label: string; icon: IconName }[] = [{ value: 'light', label: 'Light', icon: 'sun' }, { value: 'dark', label: 'Dark', icon: 'moon' }, { value: 'system', label: 'System', icon: 'monitor' }];
export default function More() {
  const { db, setFilter, setSearch, resetShop, refresh } = useShop();
  const { colors, mode, setMode } = useAppTheme();
  const market = useMarket();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const actions: { title: string; description: string; icon: IconName; warn?: boolean; onPress: () => void }[] = [
    { title: 'Add product', description: 'Give a new item a place on your shelves', icon: 'plus', onPress: () => router.push('/inventory/new') },
    { title: 'Receive stock', description: 'Record a delivery and update quantities', icon: 'download', onPress: () => router.push('/inventory/receive') },
    { title: 'Low-stock items', description: 'See which shelves need attention', icon: 'circle-alert', warn: true, onPress: () => { setFilter('low'); setSearch(''); router.navigate('/inventory'); } },
    { title: 'Shop details', description: 'Name, contact and receipt details', icon: 'store', onPress: () => router.push('/settings/shop') },
  ];
  async function reset() {
    setResetting(true);
    try { await resetShop(); }
    finally { setResetting(false); setConfirmReset(false); }
  }
  return <TabScreen title="More" eyebrow="The little things that keep your shop going" onRefresh={refresh}>
    <Tile style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
      <BrandMark size={52} /><View style={{ flex: 1, minWidth: 0, gap: 6 }}><Text style={market.heading}>{db.shop.name}</Text><Text style={market.small}>One shop · XAF · on-device storage</Text><Pill tone="info" icon="smartphone" label={db.demo ? 'Demo data · Saved on device' : 'Saved on device'} /></View>
    </Tile>
    <SectionTitle title="Appearance" />
    <Tile style={{ gap: 12 }}>
      <View style={market.row}><IconBadge name={mode === 'dark' ? 'moon' : mode === 'light' ? 'sun' : 'monitor'} size={38} /><View style={{ flex: 1 }}><Text style={[market.label, market.number]}>Theme</Text><Text style={market.small}>{mode === 'system' ? 'Follows your device setting' : `${mode === 'dark' ? 'Dark' : 'Light'} theme always on`}</Text></View></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{themeOptions.map(o => <Chip key={o.value} radio label={o.label} icon={o.icon} active={mode === o.value} onPress={() => setMode(o.value)} />)}</View>
    </Tile>
    <SectionTitle title="Your shop" />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{actions.map(a => <Tile key={a.title} onPress={a.onPress} label={`${a.title}. ${a.description}`} tone={a.warn ? 'warning' : 'surface'} style={{ flexGrow: 1, flexBasis: '45%', minHeight: 150, justifyContent: 'space-between' }}>
      <IconBadge name={a.icon} size={42} bg={a.warn ? colors.surface : colors.soft} color={a.warn ? colors.alert : colors.text} />
      <View style={{ gap: 2 }}><View style={market.row}><Text style={[market.label, market.number, { flex: 1 }]}>{a.title}</Text><Icon name="chevron-right" size={16} color={colors.muted} /></View><Text style={market.small}>{a.description}</Text></View>
    </Tile>)}</View>
    <SectionTitle title="Made for the everyday" />
    <Tile><View style={market.row}><IconBadge name="smartphone" size={34} /><Text style={[market.label, market.number, { flex: 1 }]}>Your shop stays on this device</Text></View><Text style={market.small}>{db.demo
      ? 'This shop contains demo products and sales. Changes are saved only on this device. Removing the app or clearing its storage deletes this data. There is no cloud backup or account.'
      : 'Your products, sales and receipts are saved only on this device. Removing the app or clearing its storage deletes this data. There is no cloud backup, so keep your phone safe.'}</Text></Tile>
    <Tile><View style={market.row}><IconBadge name="info" size={34} bg={colors.infoBg} color={colors.info} /><Text style={[market.label, market.number, { flex: 1 }]}>Stock and sales, not payments</Text></View><Text style={market.small}>StockMate records stock and sales, not payments. Taxes and discounts are not configured in this version. Estimated gross profit does not include shop expenses.</Text></Tile>
    <SectionTitle title="Shop data" />
    <Tile tone="warning" style={{ gap: 12 }}>
      <View style={market.row}><IconBadge name="triangle-alert" size={38} bg={colors.surface} color={colors.alert} /><Text style={[market.label, market.number, { flex: 1, color: colors.alert }]}>Start over with a clean shop</Text></View>
      <Text style={market.small}>{db.demo
        ? 'Erase the demo records and every change you made, then set up the shop again — empty or with fresh demo data. Your receipts cannot be recovered after this.'
        : 'Erase every product, sale and receipt on this device and run first-launch setup again. This cannot be undone — there is no cloud copy.'}</Text>
      <Tile tone="surface" onPress={() => setConfirmReset(true)} label="Reset shop data. Erases everything on this device." style={{ alignSelf: 'flex-start', paddingVertical: 12, paddingHorizontal: 16, minHeight: 48 }}>
        <View style={market.row}><Icon name="circle-x" size={18} color={colors.alert} /><Text style={[market.label, market.number, { color: colors.alert }]}>Reset shop data</Text></View>
      </Tile>
    </Tile>
    <View style={[market.row, { justifyContent: 'center', paddingVertical: 8 }]}><Icon name="circle-check" size={16} color={colors.muted} /><Text style={market.small}>StockMate · Version {version}</Text></View>
    <ConfirmDialog visible={confirmReset} title="Reset shop data?" onCancel={() => setConfirmReset(false)} onConfirm={() => void reset()} busy={resetting} confirmLabel="Erase everything">
      <Text variant="bodyLarge">This permanently deletes <Text style={{ fontWeight: '700' }}>{db.products.length} products, {db.sales.length} receipts and the whole stock history</Text> on this device, then restarts first-launch setup.</Text>
      <Text variant="bodyMedium" style={{ color: colors.muted }}>StockMate keeps no cloud copy, so erased data cannot be recovered. Consider sharing or noting down important receipts first.</Text>
    </ConfirmDialog>
  </TabScreen>;
}
