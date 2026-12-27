// Live team tracking: teams, team codes, storage, and what each viewer may see.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import competitors from '../../content/competitors.json' with { type: 'json' };
import settings from '../../content/live.json' with { type: 'json' };
import plan from '../../static/planner/event-plan.json' with { type: 'json' };
import { clean, miles, montanaDay, passed, segments, simplify } from './track-math.mjs';

export { settings };

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const teams = (competitors.competitors ?? []).map((t, i) => ({
  no: i + 1, slug: slug(t.team), team: t.team, vehicle: t.vehicle,
}));

// LIVE_KEY is the organizer password, set in Netlify and never in this public repository.
// Every team's private code is calculated from it, so there is no list of codes to leak.
const organizerKey = () => process.env.LIVE_KEY || '';
export const isConfigured = () => organizerKey().length >= 12;

export const teamCode = (team) =>
  createHmac('sha256', organizerKey()).update(`team:${team.slug}`).digest('hex').slice(0, 16);

function sameText(a, b) {
  const digest = (s) => createHmac('sha256', 'compare').update(String(s)).digest();
  return timingSafeEqual(digest(a), digest(b));
}

// The iPhone app asks people to type their code, so it gets a short one: 8 letters and numbers with
// no 0/O or 1/I mix-ups. That is still about 850 billion possible codes.
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const appCode = (team) =>
  [...createHmac('sha256', organizerKey()).update(`app:${team.slug}`).digest().subarray(0, 8)]
    .map((b) => LETTERS[b % LETTERS.length]).join('');

export const teamForCode = (code) =>
  isConfigured() && code ? teams.find((t) => sameText(teamCode(t), code)) : undefined;

/** The app's code, however it was typed: spaces, dashes and lower case are all fine. */
export const teamForAppCode = (code) => {
  const typed = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return isConfigured() && typed ? teams.find((t) => sameText(appCode(t), typed)) : undefined;
};

export const isOrganizer = (req) =>
  isConfigured() && sameText(req.headers.get('authorization') ?? '', `Bearer ${organizerKey()}`);

export const eventDays = settings.tracking_days.map((d, i) => ({ ...d, number: i + 1 }));
/** Asking for this instead of a date gives every event day so far, joined together. */
export const WHOLE_EVENT = 'all';
export const isEventDay = (day) => eventDays.some((d) => d.date === day);

/** Is this a point worth keeping? The time must be close to now, and the fix not wildly off. */
export const isUsablePoint = (t, lat, lon, accuracy, now) =>
  Number.isFinite(t) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
  && t <= now + 300 && t > now - 14 * 86400 && !(accuracy > 500)
  && (isEventDay(montanaDay(t)) || !!settings.keep_test_drives);

/** Previews get their own storage so a test there can never touch the real event. */
export function openStore(context) {
  const deploy = context?.deploy?.context ?? 'dev';
  const name = deploy === 'production' ? 'live-tracking' : `live-tracking-${deploy}`;
  return getStore({ name, consistency: 'strong' });
}

const keyFor = (day, team) => `${day}/${team.slug}`;

/**
 * Change one stored record. Two phones or organizers can write at the same moment; the ETag check
 * makes sure neither overwrites the other. `change` gets the current value and returns the new one,
 * or undefined to leave it alone. Gives back false if it never got a turn.
 */
export async function updateRecord(store, key, empty, change) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const found = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    const next = change(found?.data ?? structuredClone(empty));
    if (next === undefined) return true;
    const { modified } = await store.setJSON(key, next, found ? { onlyIfMatch: found.etag } : { onlyIfNew: true });
    if (modified) return true;
    await new Promise((done) => setTimeout(done, 30 + Math.random() * 120 * (attempt + 1)));
  }
  return false;
}

/** Add points to a team's day. Phones resend after lost signal, so points can arrive late or twice. */
export async function addPoints(store, team, points, { battery, now }) {
  const byDay = Map.groupBy(points, (p) => montanaDay(p[0]));
  for (const [day, list] of byDay) {
    const saved = await updateRecord(store, keyFor(day, team), { points: [] }, (record) => {
      const have = new Set(record.points.map((p) => p[0]));
      const fresh = list.filter((p) => !have.has(p[0]) && have.add(p[0]));
      if (!fresh.length) return undefined;
      record.points.push(...fresh);
      record.points.sort((a, b) => a[0] - b[0]);
      record.received = now;
      if (battery != null) record.battery = battery;
      return record;
    });
    if (!saved) return false;
  }
  return true;
}

export const addPoint = (store, team, point, more) => addPoints(store, team, [point], more);

export const readTeamDay = (store, day, team) =>
  store.get(keyFor(day, team), { type: 'json', consistency: 'strong' });

export const deleteDay = (store, day) =>
  Promise.all(teams.map((team) => store.delete(keyFor(day, team))));

// Teams the organizers have marked as broken down: { slug: { day } }, the event day it happened.
const OUT_KEY = 'broken-down';
export const readBrokenDown = async (store) =>
  (await store.get(OUT_KEY, { type: 'json', consistency: 'strong' })) ?? {};

export async function markBrokenDown(store, team, day) {
  const all = await readBrokenDown(store);
  if (day) all[team.slug] = { day }; else delete all[team.slug];
  await store.setJSON(OUT_KEY, all);
}

/**
 * One team on one day, from that day's points. With nothing from that day, `earlier` (the team's
 * latest earlier event day with points) gives its last known spot, so it stays on the map.
 * `today` is the day being watched: a last spot from any other day is labeled with its day.
 */
export function teamView(team, points, { places = [], earlier = null, brokenDown = null, today = null, tolerance = 20 } = {}) {
  const segs = segments(clean(points));
  const from = points.length ? points : earlier?.points ?? [];
  const last = from[from.length - 1];
  const lastDay = last && montanaDay(last[0]);
  return {
    no: team.no, team: team.team, vehicle: team.vehicle,
    last: last ? { t: last[0], ll: [last[1], last[2]], ...(lastDay !== today && { day: lastDay }) } : null,
    miles: Math.round(miles(segs)),
    passed: passed(segs, places),
    trail: segs.map((s) => simplify(s, tolerance).map((p) => [p[1], p[2]])),
    brokenDown,
  };
}

/** Everything the map needs for one day, or the whole event. Points newer than `cutoff` are left out. */
export async function dayView(store, day, cutoff, { organizer = false } = {}) {
  if (day === WHOLE_EVENT) return wholeEventView(store, cutoff, { organizer });
  const number = eventDays.find((d) => d.date === day)?.number;
  const places = plan.waypoints.filter((w) => w.day === number);
  const before = eventDays.filter((d) => number && d.number < number).reverse();
  const out = await readBrokenDown(store);
  const upTo = (record) => (record?.points ?? []).filter((p) => p[0] <= cutoff);
  const list = await Promise.all(teams.map(async (team) => {
    const record = await readTeamDay(store, day, team);
    const points = upTo(record);
    let earlier = null;
    if (!points.length) {
      for (const d of before) {
        const old = upTo(await readTeamDay(store, d.date, team));
        if (old.length) { earlier = { points: old }; break; }
      }
    }
    const down = out[team.slug]?.day;
    return {
      ...teamView(team, points, { places, earlier, today: day, brokenDown: down && down <= day ? down : null }),
      ...(organizer && { code: teamCode(team), received: record?.received ?? null, battery: record?.battery ?? null }),
    };
  }));
  return { day, asOf: cutoff, teams: list };
}

async function wholeEventView(store, cutoff, { organizer }) {
  const today = montanaDay(cutoff);
  const out = await readBrokenDown(store);
  const list = await Promise.all(teams.map(async (team) => {
    const records = await Promise.all(eventDays.map((d) => readTeamDay(store, d.date, team)));
    const points = records.flatMap((r) => r?.points ?? []).filter((p) => p[0] <= cutoff);
    const latest = records.findLast((r) => r);
    return {
      ...teamView(team, points, { places: plan.waypoints, today, tolerance: 40, brokenDown: out[team.slug]?.day ?? null }),
      ...(organizer && { code: teamCode(team), received: latest?.received ?? null, battery: latest?.battery ?? null }),
    };
  }));
  return { day: WHOLE_EVENT, asOf: cutoff, teams: list };
}

export const json = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
