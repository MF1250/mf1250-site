// The same storage for the browser, used for the clickable preview and for tests.
import type { Point } from './geo';

type Rec = { p: Point; accuracy: number | null; send: 0 | 1 | 2 };
export type Row = { p: Point; send: boolean };
const KEY = 'misfire:';
const box: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = (() => {
  try { localStorage.setItem(`${KEY}ok`, '1'); return localStorage; } catch {
    const m = new Map<string, string>();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } };
  }
})();
export function get<T>(key: string, fallback: T): T {
  const v = box.getItem(KEY + key);
  return v === null ? fallback : (JSON.parse(v) as T);
}
export function set(key: string, value: unknown): void {
  if (value === undefined || value === null) box.removeItem(KEY + key); else box.setItem(KEY + key, JSON.stringify(value));
}
let route: Rec[] = get<Rec[]>('route', []);
const save = () => set('route', route);

export function savePoints(rows: (Row & { accuracy: number | null })[]): void {
  for (const { p, accuracy, send } of rows) if (!route.some((r) => r.p[0] === p[0])) route.push({ p, accuracy, send: send ? 1 : 0 });
  route.sort((a, b) => a.p[0] - b.p[0]); save();
}
export const lastPoint = (): Point | null => route.at(-1)?.p ?? null;
export const lastPicked = (): Point | null => route.findLast((r) => r.send > 0)?.p ?? null;
export const waiting = (limit: number) => route.filter((r) => r.send === 1).slice(0, limit).map((r) => [...r.p, r.accuracy ?? 0]);
export const waitingCount = () => route.filter((r) => r.send === 1).length;
export function markSent(times: number[]): void { const s = new Set(times); route.forEach((r) => { if (s.has(r.p[0])) r.send = 2; }); save(); }
export const keepHere = () => { route.forEach((r) => { if (r.send === 1) r.send = 0; }); save(); };
export const pointsBetween = (from: number, to: number): Point[] => route.filter((r) => r.p[0] >= from && r.p[0] < to).map((r) => r.p);
export const eraseRoute = () => { route = []; save(); };
