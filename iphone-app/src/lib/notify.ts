// Shows organizers' alerts on the lock screen while the route is recording in the background.
import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';
import * as db from './db';
import type { Alert } from './types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export const askToNotify = () => Notifications.requestPermissionsAsync().then((r) => r.granted, () => false);

/** Tell the person about alerts they haven't been told about. With the app open, the bell does that. */
export async function notifyNew(alerts: Alert[]): Promise<void> {
  const told = db.get<number>('told', 0), newest = Math.max(told, ...alerts.map((a) => a.t));
  if (newest === told) return;
  db.set('told', newest);
  if (!told || AppState.currentState === 'active') return;
  for (const a of alerts.filter((x) => x.t > told).slice(0, 3).reverse()) {
    await Notifications.scheduleNotificationAsync({ content: { title: 'Misfire 1250 organizers', body: a.text, sound: true }, trigger: null }).catch(() => undefined);
  }
}
