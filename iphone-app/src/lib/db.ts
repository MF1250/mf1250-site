// What the phone keeps: the recorded route and a few settings, in one small database.
// It is written the moment each location arrives, so nothing is lost if the app is closed.
import { openDatabaseSync } from 'expo-sqlite';
import type { Point } from './geo';

export type Row = { p: Point; send: boolean };

const db = openDatabaseSync('misfire.db');
db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS route (t INTEGER PRIMARY KEY, lon REAL NOT NULL, lat REAL NOT NULL, accuracy REAL, send INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS waiting ON route (send) WHERE send = 1;
  CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
`);
type Rec = { t: number; lon: number; lat: number; accuracy: number | null };
const point = (r: Rec): Point => [r.t, r.lon, r.lat];

export function get<T>(key: string, fallback: T): T {
  const row = db.getFirstSync<{ v: string }>('SELECT v FROM kv WHERE k = ?', key);
  return row ? (JSON.parse(row.v) as T) : fallback;
}
export function set(key: string, value: unknown): void {
  if (value === undefined || value === null) db.runSync('DELETE FROM kv WHERE k = ?', key);
  else db.runSync('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', key, JSON.stringify(value));
}

export function savePoints(rows: (Row & { accuracy: number | null })[]): void {
  db.withTransactionSync(() => {
    for (const { p, accuracy, send } of rows) {
      db.runSync('INSERT OR IGNORE INTO route (t, lon, lat, accuracy, send) VALUES (?, ?, ?, ?, ?)', p[0], p[1], p[2], accuracy, send ? 1 : 0);
    }
  });
}
export const lastPoint = (): Point | null => {
  const r = db.getFirstSync<Rec>('SELECT * FROM route ORDER BY t DESC LIMIT 1');
  return r ? point(r) : null;
};
/** The newest point picked for the shared map, sent or not. */
export const lastPicked = (): Point | null => {
  const r = db.getFirstSync<Rec>('SELECT * FROM route WHERE send > 0 ORDER BY t DESC LIMIT 1');
  return r ? point(r) : null;
};
/** send: 0 stays here, 1 is waiting to go, 2 has gone. */
export const waiting = (limit: number) =>
  db.getAllSync<Rec>('SELECT * FROM route WHERE send = 1 ORDER BY t LIMIT ?', limit).map((r) => [r.t, r.lon, r.lat, r.accuracy ?? 0]);
export const waitingCount = () => db.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM route WHERE send = 1')?.n ?? 0;
export function markSent(times: number[]): void {
  db.withTransactionSync(() => { for (const t of times) db.runSync('UPDATE route SET send = 2 WHERE t = ?', t); });
}
/** A practice drive stays here even if the phone joins a team later. */
export const keepHere = () => { db.runSync('UPDATE route SET send = 0 WHERE send = 1'); };
export const pointsBetween = (from: number, to: number): Point[] =>
  db.getAllSync<Rec>('SELECT * FROM route WHERE t >= ? AND t < ? ORDER BY t', from, to).map(point);
export const eraseRoute = () => { db.runSync('DELETE FROM route'); };
