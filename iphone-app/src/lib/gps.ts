// The phone's GPS. Once started it keeps running with the screen off, and iOS starts the app again
// by itself if it had to close it.
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { Permission } from './store';

export type Fix = { t: number; lon: number; lat: number; accuracy: number | null };
const TASK = 'misfire-route';
const fix = (l: Location.LocationObject): Fix => ({
  t: Math.round(l.timestamp / 1000), lon: +l.coords.longitude.toFixed(6), lat: +l.coords.latitude.toFixed(6), accuracy: l.coords.accuracy,
});

/** Must run as soon as the app's code loads, because iOS can open the app just for this. */
export function onFixes(handle: (fixes: Fix[]) => Promise<void>): void {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
    if (!error && data?.locations?.length) await handle(data.locations.map(fix));
  });
}

export async function permission(): Promise<Permission> {
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) return fg.canAskAgain ? 'unknown' : 'none';
  return (await Location.getBackgroundPermissionsAsync()).granted ? 'always' : 'while';
}
export async function askPermission(): Promise<Permission> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (!fg.granted) return 'none';
  await Location.requestBackgroundPermissionsAsync().catch(() => undefined);
  return permission();
}

export const running = () => Location.hasStartedLocationUpdatesAsync(TASK);
export const start = () => Location.startLocationUpdatesAsync(TASK, {
  accuracy: Location.Accuracy.BestForNavigation,
  distanceInterval: 25,
  activityType: Location.ActivityType.AutomotiveNavigation,
  pausesUpdatesAutomatically: false,
  showsBackgroundLocationIndicator: true,
  foregroundService: { notificationTitle: 'Recording your route', notificationBody: 'Misfire 1250 is saving your team’s route.', notificationColor: '#003478' },
});
export const stop = async () => { if (await running()) await Location.stopLocationUpdatesAsync(TASK); };

/** Where the phone is right now, for the emergency page and car trouble. */
export async function whereAmI(): Promise<Fix | null> {
  if (!(await Location.getForegroundPermissionsAsync()).granted && !(await Location.requestForegroundPermissionsAsync()).granted) return null;
  const quick = await Location.getLastKnownPositionAsync({ maxAge: 20000, requiredAccuracy: 60 });
  return fix(quick ?? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
}
