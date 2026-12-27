// Records the team's route: start, stop, and what to do with each location.
import * as db from './db';
import { worthSending, type Point } from './geo';
import * as gps from './gps';
import { app, updateRecorder } from './store';
import { inBackground, isLiveTeam, sendRoute } from './sync';

const TOO_VAGUE = 120; // meters. A worse fix than this would draw the car off the road.

gps.onFixes(async (fixes) => {
  if (!db.get('recording', false)) return;
  const live = isLiveTeam();
  let previous = db.lastPoint(), sent = live ? db.lastPicked() : null;
  const rows: Parameters<typeof db.savePoints>[0] = [];
  for (const f of fixes.sort((a, b) => a.t - b.t)) {
    const p: Point = [f.t, f.lon, f.lat];
    if ((f.accuracy ?? 0) > TOO_VAGUE || (previous && p[0] <= previous[0])) continue;
    const send = live && worthSending(sent, previous, p);
    rows.push({ p, accuracy: f.accuracy, send });
    previous = p;
    if (send) sent = p;
  }
  if (rows.length) {
    db.savePoints(rows);
    updateRecorder({ on: true, last: rows.at(-1)!.p, waiting: db.waitingCount() });
  }
  await inBackground();
});

/** Starts recording. False means iOS said no to location, and the screen explains how to fix it. */
export async function startRecording(): Promise<boolean> {
  const permission = await gps.askPermission();
  updateRecorder({ permission });
  if (permission === 'none') return false;
  const since = Math.floor(Date.now() / 1000);
  db.set('recording', true);
  db.set('since', since);
  await gps.start();
  updateRecorder({ on: true, since, gap: null });
  return true;
}

export async function stopRecording(): Promise<void> {
  db.set('recording', false);
  db.set('since', null);
  await gps.stop();
  updateRecorder({ on: false, since: null, gap: null });
  void sendRoute();
}

/** When the app opens: keep going if it was recording, and say so if some of the drive was missed. */
export async function resumeRecording(): Promise<void> {
  const permission = await gps.permission().catch(() => 'unknown' as const);
  updateRecorder({ permission });
  if (!db.get('recording', false)) return;
  const last = db.lastPoint(), now = Math.floor(Date.now() / 1000);
  const wasRunning = await gps.running();
  if (!wasRunning && permission !== 'none' && permission !== 'unknown') await gps.start();
  const missed = !wasRunning && last && now - last[0] > 600 ? { from: last[0], to: now } : null;
  updateRecorder({ on: true, gap: missed ?? app().recorder.gap });
}

export function eraseRoute(): void {
  db.eraseRoute();
  updateRecorder({ last: null, waiting: 0, sentAt: null });
}
