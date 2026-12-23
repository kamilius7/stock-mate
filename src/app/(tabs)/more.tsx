import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Switch, Text } from 'react-native-paper';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useShop } from '../../state/ShopProvider';
import { useAppTheme, type ThemeMode } from '../../theme/ThemeProvider';
import { BrandMark, ConfirmDialog, Icon, IconBadge, type IconName } from '../../components/stockmate/ui';
import { Chip, Pill, SectionTitle, TabScreen, Tile, useMarket } from '../../components/stockmate/bento';
import { exportBackup, pickBackupFile } from '../../services/backup';
import { disableAlerts, enableAlerts, getAlertsEnabled } from '../../services/alerts';

const themeOptions: { value: ThemeMode; label: string; icon: IconName }[] = [{ value: 'light', label: 'Light', icon: 'sun' }, { value: 'dark', label: 'Dark', icon: 'moon' }, { value: 'system', label: 'System', icon: 'monitor' }];
export default function More() {
  const { db, setFilter, setSearch, resetShop, restoreShop, refresh, notify } = useShop();
  const { colors, mode, setMode } = useAppTheme();
  const market = useMarket();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<unknown | null>(null);
  const [alertsOn, setAlertsOn] = useState(false);
  useEffect(() => { getAlertsEnabled().then(setAlertsOn).catch(() => undefined); }, []);
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const actions: { title: string; icon: IconName; warn?: boolean; onPress: () => void }[] = [
    { title: 'Add product', icon: 'plus', onPress: () => router.push('/inventory/new') },
    { title: 'Receive stock', icon: 'download', onPress: () => router.push('/inventory/receive') },
    { title: 'Low-stock items', icon: 'circle-alert', warn: true, onPress: () => { setFilter('low'); setSearch(''); router.navigate('/inventory'); } },
    { title: 'Shop details', icon: 'store', onPress: () => router.push('/settings/shop') },
    { title: 'Users & login', icon: 'users', onPress: () => router.push('/settings/users') },
    { title: 'Reports', icon: 'chart-column', onPress: () => router.push('/reports') },
  ];
  async function reset() {
    setResetting(true);
    try { await resetShop(); }
    finally { setResetting(false); setConfirmReset(false); }
  }
  async function toggleAlerts(on: boolean) {
    if (on) {
      const ok = await enableAlerts();
      setAlertsOn(ok);
      notify(ok ? 'Low-stock alerts on — a daily reminder while anything runs low.' : 'Notifications are blocked. Allow them for StockMate in your device settings.');
    } else {
      await disableAlerts();
      setAlertsOn(false);
      notify('Low-stock alerts off.');
    }
  }
  async function backUp() {
    setBackingUp(true);
    try { notify(await exportBackup(db)); }
    catch (e) { notify(e instanceof Error ? e.message : 'Could not create the backup file.'); }
    finally { setBackingUp(false); }
  }
  async function restore() {
    setRestoring(true);
    try { setPendingBackup(await pickBackupFile()); }
    catch (e) { notify(e instanceof Error ? e.message : 'Could not read that backup file.'); }
    finally { setRestoring(false); }
  }
  async function confirmRestore() {
    setRestoring(true);
    try { await restoreShop(pendingBackup); setPendingBackup(null); notify('Backup restored.'); }
    catch (e) { notify(e instanceof Error ? e.message : 'Could not restore that backup.'); }
    finally { setRestoring(false); }
  }
  return <TabScreen title="More" onRefresh={refresh}>
    <Tile style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
      <BrandMark size={52} /><View style={{ flex: 1, minWidth: 0, gap: 6 }}><Text style={market.heading}>{db.shop.name}</Text><Text style={market.small}>One shop · XAF · on-device storage</Text>{db.demo && <Pill tone="info" icon="smartphone" label="Demo data · Saved on device" />}</View>
    </Tile>
    <SectionTitle title="Appearance" />
    <Tile style={{ gap: 12 }}>
      <View style={market.row}><IconBadge name={mode === 'dark' ? 'moon' : mode === 'light' ? 'sun' : 'monitor'} size={38} /><View style={{ flex: 1 }}><Text style={[market.label, market.number]}>Theme</Text><Text style={market.small}>{mode === 'system' ? 'Follows your device setting' : `${mode === 'dark' ? 'Dark' : 'Light'} theme always on`}</Text></View></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{themeOptions.map(o => <Chip key={o.value} radio label={o.label} icon={o.icon} active={mode === o.value} onPress={() => setMode(o.value)} />)}</View>
    </Tile>
    <SectionTitle title="Alerts" />
    <Tile style={{ gap: 12 }}>
      <View style={market.row}>
        <IconBadge name="bell" size={38} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text style={[market.label, market.number]}>Low-stock alerts</Text><Text style={market.small}>{alertsOn ? 'A daily reminder while anything runs low' : 'Off'}</Text></View>
        <Switch value={alertsOn} onValueChange={v => void toggleAlerts(v)} accessibilityLabel="Low-stock alerts" />
      </View>
    </Tile>
    <SectionTitle title="Your shop" />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{actions.map(a => <Tile key={a.title} onPress={a.onPress} label={a.title} tone={a.warn ? 'warning' : 'surface'} style={{ flexGrow: 1, flexBasis: '45%', minHeight: 118, justifyContent: 'space-between' }}>
      <IconBadge name={a.icon} size={42} bg={a.warn ? colors.surface : colors.soft} color={a.warn ? colors.alert : colors.text} />
      <View style={market.row}><Text style={[market.label, market.number, { flex: 1 }]}>{a.title}</Text><Icon name="chevron-right" size={16} color={colors.muted} /></View>
    </Tile>)}</View>
    <SectionTitle title="Shop data" />
    <Tile style={{ gap: 12 }}>
      <View style={market.row}><IconBadge name="file-text" size={38} /><Text style={[market.label, market.number, { flex: 1 }]}>Backup and restore</Text></View>
      <Text style={market.small}>Save a backup file of the whole shop, or restore one. No internet needed.</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Tile tone="soft" onPress={() => void backUp()} label="Back up shop data to a file" style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, minHeight: 56, opacity: backingUp ? 0.5 : 1 }}>
          <Icon name="download" size={20} /><Text style={[market.label, market.number, { flex: 1 }]}>{backingUp ? 'Preparing…' : 'Back up'}</Text>
        </Tile>
        <Tile tone="soft" onPress={() => void restore()} label="Restore shop data from a backup file" style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, minHeight: 56, opacity: restoring ? 0.5 : 1 }}>
          <Icon name="history" size={20} /><Text style={[market.label, market.number, { flex: 1 }]}>{restoring && !pendingBackup ? 'Opening…' : 'Restore'}</Text>
        </Tile>
      </View>
    </Tile>
    <Tile tone="warning" style={{ gap: 12 }}>
      <View style={market.row}><IconBadge name="triangle-alert" size={38} bg={colors.surface} color={colors.alert} /><Text style={[market.label, market.number, { flex: 1, color: colors.alert }]}>Start over with a clean shop</Text></View>
      <Text style={market.small}>Erases everything on this device. This cannot be undone.</Text>
      <Tile tone="surface" onPress={() => setConfirmReset(true)} label="Reset shop data. Erases everything on this device." style={{ alignSelf: 'flex-start', paddingVertical: 12, paddingHorizontal: 16, minHeight: 48 }}>
        <View style={market.row}><Icon name="circle-x" size={18} color={colors.alert} /><Text style={[market.label, market.number, { color: colors.alert }]}>Reset shop data</Text></View>
      </Tile>
    </Tile>
    <View style={[market.row, { justifyContent: 'center', paddingVertical: 8 }]}><Icon name="circle-check" size={16} color={colors.muted} /><Text style={market.small}>StockMate · Version {version}</Text></View>
    <ConfirmDialog visible={confirmReset} title="Reset shop data?" onCancel={() => setConfirmReset(false)} onConfirm={() => void reset()} busy={resetting} confirmLabel="Erase everything">
      <Text variant="bodyLarge">This permanently deletes <Text style={{ fontWeight: '700' }}>{db.products.length} products, {db.sales.length} receipts and the whole stock history</Text> on this device, then restarts first-launch setup.</Text>
      <Text variant="bodyMedium" style={{ color: colors.muted }}>StockMate keeps no cloud copy — this cannot be undone.</Text>
    </ConfirmDialog>
    <ConfirmDialog visible={pendingBackup !== null} title="Restore this backup?" onCancel={() => setPendingBackup(null)} onConfirm={() => void confirmRestore()} busy={restoring} confirmLabel="Replace my shop">
      <Text variant="bodyLarge">The backup <Text style={{ fontWeight: '700' }}>replaces everything currently on this device</Text> — products, receipts and stock history.</Text>
      <Text variant="bodyMedium" style={{ color: colors.muted }}>Back up the current shop first if you are not sure.</Text>
    </ConfirmDialog>
  </TabScreen>;
}
