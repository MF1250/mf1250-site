// Sends what the phone has saved, and fetches what's new. Nothing is thrown away until the server
// says it has it, so a day with no signal catches up on its own.
import * as Battery from 'expo-battery';
import * as api from './api';
import * as db from './db';
import { notifyNew } from './notify';
import { getSecret } from './secret';
import { app, update, updateRecorder } from './store';
import type { Trouble } from './types';

const BATCH = 500;
const nowSeconds = () => Math.floor(Date.now() / 1000);
/** A real team's phone, not the example day or a practice drive. */
export const isLiveTeam = () => { const s = app().session; return s?.role === 'team' && !s.demo && !s.practice; };
const offline = (e: unknown) => e instanceof api.ApiError && e.status === 0;

/** Runs one at a time. A second call while one is going gets the same promise. */
function single(work: () => Promise<void>): () => Promise<void> {
  let going: Promise<void> | null = null;
  return () => (going ??= work().finally(() => { going = null; }));
}

export const sendRoute = single(async () => {
  const code = await getSecret('code');
  if (!code || !isLiveTeam()) return;
  try {
    for (let batch = db.waiting(BATCH); batch.length; batch = db.waiting(BATCH)) {
      const level = await Battery.getBatteryLevelAsync().catch(() => -1);
      await api.sendPoints(code, batch, level >= 0 ? level * 100 : null);
      db.markSent(batch.map((p) => p[0]!));
      const sentAt = nowSeconds();
      db.set('sentAt', sentAt);
      updateRecorder({ waiting: db.waitingCount(), sentAt, problem: null });
      update({ online: true });
    }
  } catch (e) {
    if (offline(e)) update({ online: false });
    else if (e instanceof api.ApiError && e.status === 403) updateRecorder({ problem: 'code' });
  }
});

type Message = { action: 'trouble' } & Trouble | { action: 'rolling'; t: number };
export const sendMessages = single(async () => {
  const code = await getSecret('code');
  if (!code || !isLiveTeam()) return;
  try {
    for (let box = db.get<Message[]>('outbox', []); box.length; box = db.get<Message[]>('outbox', [])) {
      const next = box[0]!;
      await api.tell(code, next);
      // A newer message can take this one's place while it is being sent. That one still has to go.
      db.set('outbox', db.get<Message[]>('outbox', []).filter((m) => m.action !== next.action || m.t !== next.t));
      const { trouble } = app();
      if (next.action === 'trouble' && trouble?.report.t === next.t) update({ trouble: { ...trouble, sent: true } });
    }
  } catch (e) { if (offline(e)) update({ online: false }); }
});
/** Only the newest message matters, so it replaces any that are still waiting. */
export function queueMessage(m: Message): void {
  if (!isLiveTeam()) return;
  db.set('outbox', [m]);
  void sendMessages();
}

export const refreshFeed = single(async () => {
  const s = app().session;
  if (!s || s.demo) return;
  try {
    if (s.role === 'org') {
      const org = await api.organizerFeed(await getSecret('organizer') ?? '');
      update({ org, feed: org, feedAt: nowSeconds(), online: true });
    } else {
      const code = isLiveTeam() ? await getSecret('code') : null;
      const feed = await api.feed(code ?? undefined).catch((e) => {
        if (code && e instanceof api.ApiError && e.status === 403) return api.feed();
        throw e;
      });
      update({ feed, feedAt: nowSeconds(), online: true });
      await notifyNew(feed.alerts);
    }
  } catch (e) { if (offline(e)) update({ online: false }); }
});

/** Everyone's routes for one day ('all' for the whole event). The last answer stays for no signal. */
export async function refreshLive(day: string): Promise<void> {
  const s = app().session;
  if (!s || s.demo) return;
  try {
    const view = s.role === 'org' ? await api.organizerLive(await getSecret('organizer') ?? '', day) : await api.live(day);
    if (app().session === s) update({ live: { ...app().live, [day]: view }, online: true });
  } catch (e) { if (offline(e)) update({ online: false }); }
}

/** New wording, places or schedule from the website, so those changes don't need a new app version. */
export const refreshContent = single(async () => {
  try {
    const fresh = await api.content();
    if (!Array.isArray(fresh.places) || !Array.isArray(fresh.days) || !fresh.rules?.sections) return;
    db.set('content', fresh);
    update({ content: { ...app().content, ...fresh } });
  } catch { /* the saved copy still works */ }
});

let feedDue = 0, sendDue = 0;
/** Called for every batch of locations, also with the screen off. */
export async function inBackground(): Promise<void> {
  const t = nowSeconds();
  if (t >= sendDue) { sendDue = t + 30; await Promise.all([sendRoute(), sendMessages()]); }
  if (t >= feedDue) { feedDue = t + 120; await refreshFeed(); }
}
export const syncAll = () => Promise.all([sendRoute(), sendMessages(), refreshFeed(), refreshContent()]);
