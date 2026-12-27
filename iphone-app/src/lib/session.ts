// Who is using the app: a team, someone following along, or an organizer.
import * as api from './api';
import { startDemoClock } from './clock';
import * as db from './db';
import { DEMO_NOW, DEMO_TEAM, DRIVE_START, demoFeed, demoLive, demoOrganizer, demoSpot } from './demo';
import { resumeRecording, stopRecording } from './recorder';
import { setSecret } from './secret';
import { app, update, updateRecorder, type State } from './store';
import { refreshFeed } from './sync';
import type { Role } from './types';

const CLEAR: Partial<State> = { feed: null, feedAt: null, live: {}, org: null, trouble: null, seenAlert: 0 };

/** The code someone types, tidied up: "abcd-2345 " and "ABCD2345" are the same. */
export const tidyCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');

export async function joinTeam(typed: string): Promise<void> {
  const code = tidyCode(typed), team = await api.join(code);
  await setSecret('code', code);
  db.keepHere();
  update({ ...CLEAR, session: { role: 'team', demo: false, practice: false, team } });
  void refreshFeed();
}
/** Records for real, but nothing leaves the phone. For trying it out before codes go out. */
export function startPractice(): void {
  update({ ...CLEAR, session: { role: 'team', demo: false, practice: true, team: { no: 0, slug: 'practice', team: 'Practice drive', vehicle: '' } } });
  void refreshFeed();
}
export function follow(): void {
  update({ ...CLEAR, session: { role: 'fan', demo: false, practice: false, team: null } });
  void refreshFeed();
}
export async function organize(password: string): Promise<void> {
  const org = await api.organizerFeed(password);
  await setSecret('organizer', password);
  update({ ...CLEAR, session: { role: 'org', demo: false, practice: false, team: null }, org, feed: org });
}

export function showExample(role: Role): void {
  if (!app().session?.demo) startDemoClock();
  const days = app().content.days, delay = role === 'org' ? 0 : app().content.delay, org = role === 'org' ? demoOrganizer() : null;
  update({
    ...CLEAR, session: { role, demo: true, practice: false, team: role === 'team' ? DEMO_TEAM : null }, online: true, org, done: {},
    feed: org ?? demoFeed(role === 'team'), feedAt: DEMO_NOW, live: Object.fromEntries(['all', ...days.map((d) => d.date)].map((d) => [d, demoLive(d, delay)])),
  });
  if (role === 'team') {
    const [lon, lat] = demoSpot(DRIVE_START);
    updateRecorder({ on: true, since: DEMO_NOW - 6.1 * 3600, last: [DEMO_NOW, lon, lat], permission: 'always', waiting: 0, sentAt: DEMO_NOW, problem: null, gap: null });
  }
}

/** Back to the first screen. A recorded route stays on the phone until it is erased. */
export async function leave(): Promise<void> {
  const { session } = app();
  if (session?.demo) {
    update({ session: null });
    update({ ...CLEAR, done: {} });
    updateRecorder({ on: false, since: null, last: db.lastPoint(), waiting: db.waitingCount(), sentAt: null, problem: null, gap: null });
    await resumeRecording();
    return;
  }
  if (session?.role === 'team') { await stopRecording(); await setSecret('code', null); db.set('outbox', []); }
  if (session?.role === 'org') await setSecret('organizer', null);
  update({ ...CLEAR, session: null });
}
