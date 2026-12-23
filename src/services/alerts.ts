import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import type { Database } from '../types/models';
import { needsRestocking } from './calculations';

/**
 * Low-stock alerts: a single daily local reminder (7:30) while any product is
 * at or below its threshold. Fully on-device — a local notification, not a
 * push service; the app still has no internet permission. The on/off choice is
 * a device preference, not shop data, so it lives in its own storage key.
 *
 * Best-effort by design: web and runtimes without notification support simply
 * no-op, and a denied system permission never blocks selling.
 */
const enabledKey = 'stockmate.lowStockAlerts.v1';
const notificationId = 'low-stock-daily';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

export async function getAlertsEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(enabledKey)) === 'on';
}

async function permissionGranted(request: boolean): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!request || !current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Turn alerts on. Returns false (and leaves them off) when the system permission is refused. */
export async function enableAlerts(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!(await permissionGranted(true))) return false;
  await AsyncStorage.setItem(enabledKey, 'on');
  return true;
}

export async function disableAlerts(): Promise<void> {
  await AsyncStorage.setItem(enabledKey, 'off');
  await cancelReminder().catch(() => undefined);
}

async function cancelReminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter(n => n.identifier === notificationId).map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

/**
 * Keep the daily reminder in step with the data: scheduled while anything is
 * low, cancelled when shelves are healthy or alerts are off. Called after
 * every load/transaction; failures are swallowed by callers.
 */
export async function syncLowStockAlert(db: Database): Promise<void> {
  if (Platform.OS === 'web') return;
  if (!(await getAlertsEnabled())) return;
  if (!(await permissionGranted(false))) return;
  const low = db.products.filter(needsRestocking);
  await cancelReminder();
  if (!low.length) return;
  await Notifications.scheduleNotificationAsync({
    identifier: notificationId,
    content: {
      title: 'Low stock',
      body: `${low.length} ${low.length === 1 ? 'product needs' : 'products need'} restocking — ${low.slice(0, 3).map(p => p.name).join(', ')}${low.length > 3 ? '…' : ''}`,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 7, minute: 30 },
  });
}
