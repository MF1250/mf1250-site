// What organizers can do. In the example day the same buttons work, but only on this phone.
import * as api from './api';
import { now } from './clock';
import { getSecret } from './secret';
import { app, update } from './store';
import { refreshFeed, refreshLive } from './sync';
import type { OrganizerFeed } from './types';

async function act(body: object, example: (org: OrganizerFeed) => Partial<OrganizerFeed>): Promise<void> {
  const { session, org } = app();
  if (session?.demo) {
    if (!org) return;
    const next = { ...org, ...example(org) };
    update({ org: next, feed: next });
    return;
  }
  await api.organizerDo(await getSecret('organizer') ?? '', body);
  await refreshFeed();
}
const without = <T,>(o: Record<string, T>, key: string) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));

export const sendAlert = (text: string, to: 'everyone' | 'teams') =>
  act({ action: 'alert', text, to }, (o) => ({ alerts: [{ id: String(Math.random()), t: now(), text, to }, ...o.alerts] }));
export const removeAlert = (id: string) =>
  act({ action: 'remove-alert', id }, (o) => ({ alerts: o.alerts.filter((a) => a.id !== id) }));
export const postScores = (stage: number, points: Record<string, number | null>, final: boolean) =>
  act({ action: 'standings', stage, points, final }, (o) => {
    const kept = Object.fromEntries(Object.entries(points).filter((e): e is [string, number] => e[1] !== null));
    return { standings: { updated: now(), final, stages: Object.keys(kept).length ? { ...o.standings.stages, [stage]: kept } : without(o.standings.stages, String(stage)) } };
  });
export const clearTrouble = (team: string, t: number) =>
  act({ action: 'clear-trouble', team, t }, (o) => ({ trouble: without(o.trouble, team) }));

/** Shows a team as broken down on everyone's map, or takes that back. */
export async function markDown(day: string, no: number, down: boolean): Promise<void> {
  if (app().session?.demo) {
    const live = Object.fromEntries(Object.entries(app().live).map(([k, v]) => [k, { ...v, teams: v.teams.map((t) => (t.no === no ? { ...t, brokenDown: down ? day : null } : t)) }]));
    update({ live });
    return;
  }
  await api.markDown(await getSecret('organizer') ?? '', day, no, down);
  await refreshLive('all');
}
