// The browser's GPS, for the preview and for tests. It only runs while the page is open.
import type { Permission } from './store';

export type Fix = { t: number; lon: number; lat: number; accuracy: number | null };
let handler: ((f: Fix[]) => Promise<void>) | null = null, watch: number | null = null, state: Permission = 'unknown';
const fix = (l: GeolocationPosition): Fix => ({ t: Math.round(l.timestamp / 1000), lon: +l.coords.longitude.toFixed(6), lat: +l.coords.latitude.toFixed(6), accuracy: l.coords.accuracy });

export const onFixes = (handle: (f: Fix[]) => Promise<void>) => { handler = handle; };
export const permission = async () => state;
export const whereAmI = () => new Promise<Fix | null>((done) => {
  navigator.geolocation.getCurrentPosition((l) => done(fix(l)), () => done(null), { enableHighAccuracy: true, timeout: 10000 });
});
export const askPermission = async (): Promise<Permission> => { state = (await whereAmI()) ? 'always' : 'none'; return state; };
export const running = async () => watch !== null;
export const start = async () => {
  watch ??= navigator.geolocation.watchPosition((l) => { void handler?.([fix(l)]); }, () => undefined, { enableHighAccuracy: true });
};
export const stop = async () => { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; };
