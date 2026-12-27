// What the iPhone app adds to live tracking: alerts, posted standings and car trouble reports.
import { randomUUID } from 'node:crypto';
import { eventDays, teams, updateRecord } from './live.mjs';

const ALERTS = 'app/alerts';
const STANDINGS = 'app/standings';
const TROUBLE = 'app/trouble';
const NO_SCORES = { updated: null, final: false, stages: {} };

export const PLANS = ['fixing', 'help', 'done'];
const read = async (store, key, empty) => (await store.get(key, { type: 'json', consistency: 'strong' })) ?? empty;
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Everything on the Today and Standings tabs that is not a map. Alerts for teams stay with teams. */
export async function feed(store, { forTeams = false } = {}) {
  const [alerts, standings] = await Promise.all([read(store, ALERTS, []), read(store, STANDINGS, NO_SCORES)]);
  return {
    alerts: alerts.filter((a) => forTeams || a.to === 'everyone'),
    standings,
    teams: teams.map(({ no, slug, team, vehicle }) => ({ no, slug, team, vehicle })),
    days: eventDays,
  };
}

export async function addAlert(store, { text: words, to }, now) {
  const alert = { id: randomUUID(), t: now, text: text(words, 400), to: to === 'teams' ? 'teams' : 'everyone' };
  if (!alert.text) return { error: 'Write the alert first.' };
  const saved = await updateRecord(store, ALERTS, [], (list) => [alert, ...list].slice(0, 100));
  return saved ? { ok: true, alert } : null;
}

export async function removeAlert(store, id) {
  const saved = await updateRecord(store, ALERTS, [], (list) => list.filter((a) => a.id !== id));
  return saved ? { ok: true } : null;
}

/** Points for one stage, by team. A blank takes a team's points for that stage away again. */
export async function setStage(store, { stage, points, final }, now) {
  if (!eventDays.some((d) => d.number === stage)) return { error: 'Unknown stage.' };
  const clean = {};
  for (const [slug, value] of Object.entries(points ?? {})) {
    if (!teams.some((t) => t.slug === slug)) return { error: 'Unknown team.' };
    if (value === null || value === '') continue;
    const n = Number(value);
    if (!Number.isFinite(n) || Math.abs(n) > 100000) return { error: 'Points must be a number.' };
    clean[slug] = Math.round(n * 10) / 10;
  }
  const saved = await updateRecord(store, STANDINGS, NO_SCORES, (s) => {
    const stages = { ...s.stages, [stage]: clean };
    if (!Object.keys(clean).length) delete stages[stage];
    return { updated: now, final: !!final, stages };
  });
  return saved ? { ok: true } : null;
}

export const readTrouble = (store) => read(store, TROUBLE, {});

/** A team's newest report replaces its last one. A late, older report never replaces a newer one. */
export async function reportTrouble(store, team, body, now) {
  const t = Math.floor(Number(body.t));
  if (!PLANS.includes(body.plan)) return { error: 'Pick a plan.' };
  const [lon, lat] = Array.isArray(body.ll) ? body.ll.map(Number) : [];
  const report = {
    t: t > now - 14 * 86400 && t <= now + 300 ? t : now, received: now, plan: body.plan, note: text(body.note, 300),
    ll: Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? [+lon.toFixed(5), +lat.toFixed(5)] : null,
  };
  const saved = await updateRecord(store, TROUBLE, {}, (all) =>
    all[team.slug]?.t > report.t ? undefined : { ...all, [team.slug]: report });
  return saved ? { ok: true } : null;
}

/** The team is rolling again, or an organizer has dealt with it. */
export async function clearTrouble(store, team, t) {
  const saved = await updateRecord(store, TROUBLE, {}, (all) => {
    if (!all[team.slug] || all[team.slug].t > t) return undefined;
    const { [team.slug]: gone, ...rest } = all;
    return rest;
  });
  return saved ? { ok: true } : null;
}
