// Runs the three tracking functions against Netlify's own local Blobs server.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { BlobsServer } from '@netlify/blobs/server';

process.env.LIVE_KEY = 'a-test-password-only';
const lib = await import('../netlify/lib/live.mjs');
const math = await import('../netlify/lib/track-math.mjs');
const track = (await import('../netlify/functions/track.mjs')).default;
const live = (await import('../netlify/functions/live.mjs')).default;
const organizer = (await import('../netlify/functions/organizer.mjs')).default;

const context = { deploy: { context: 'dev' } };
const directory = mkdtempSync(join(tmpdir(), 'blobs-'));
const server = new BlobsServer({ directory, token: 'test' });
const RealDate = Date;
/** Pretend it is this moment, for code that asks what time it is. */
const setNow = (iso) => { const t = RealDate.parse(iso); Date.now = () => t; return t / 1000; };

before(async () => {
  const { port } = await server.start();
  const url = `http://localhost:${port}`;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, token: 'test', siteID: 'site' })).toString('base64');
});
after(async () => { await server.stop(); rmSync(directory, { recursive: true, force: true }); });

// Same form fields the Traccar Client app sends (HttpUploader.kt in traccar-client-sdk).
const send = (code, t, lat, lon, extra = {}) => track(new Request('https://x/api/track', {
  method: 'POST', body: new URLSearchParams({ id: code, timestamp: t, lat, lon, accuracy: 8, speed: 30, batt: 81.4, ...extra }),
}), context);
const publicView = async (day) => (await live(new Request(`https://x/api/live${day ? `?day=${day}` : ''}`), context)).json();
const organizerCall = (day, method = 'GET', key = process.env.LIVE_KEY) =>
  organizer(new Request(`https://x/api/organizer?day=${day}`, { method, headers: { authorization: `Bearer ${key}` } }), context);

const [one, two] = lib.teams;
const code = lib.teamCode(one);

test('a wrong code is refused, so the phone keeps its points', async () => {
  setNow('2027-05-12T18:00:00Z');
  assert.equal((await send('0000000000000000', Date.now() / 1000, 46, -113)).status, 403);
});

test('the public map runs behind; organizers see everything', async () => {
  const now = setNow('2027-05-12T18:00:00Z');
  assert.equal((await send(code, now - 3600, 45.7, -111.2)).status, 200);
  assert.equal((await send(code, now - 60, 45.8, -111.9)).status, 200);
  const seen = (await publicView('2027-05-12')).teams[0];
  assert.deepEqual(seen.last, { t: now - 3600, ll: [-111.2, 45.7] });
  assert.ok(!('code' in seen) && !('battery' in seen));
  assert.ok(!JSON.stringify(await publicView()).includes('45.8'));
  const full = (await (await organizerCall('2027-05-12')).json()).teams[0];
  assert.equal(full.last.t, now - 60);
  assert.equal(full.battery, 81);
  assert.equal(full.code, code);
});

test('points saved during lost signal fill in, in order, without duplicates', async () => {
  const now = setNow('2027-05-13T20:00:00Z');
  const times = Array.from({ length: 60 }, (_, i) => now - 7200 + i * 30);
  const at = (t) => [t, 46 + (t - now) / 100000, -113];
  await send(code, ...at(now - 2000));
  for (const t of times) await send(code, ...at(t));
  await send(code, ...at(times[5]));
  const { points } = await lib.readTeamDay(lib.openStore(context), '2027-05-13', one);
  assert.equal(points.length, 61);
  assert.deepEqual(points.map((p) => p[0]), points.map((p) => p[0]).toSorted((a, b) => a - b));
});

test('a point written while another is being saved is not erased', async () => {
  const now = setNow('2027-05-14T20:00:00Z');
  const real = lib.openStore(context);
  const save = (store, t) => lib.addPoint(store, two, [t, -113.5, 47], { now, battery: null });
  await save(real, now - 100);
  // Netlify's local Blobs server does not lock between its check and its write, so real parallel
  // requests can't be tested here. This slips a second write in at the worst moment instead.
  let interrupted = false;
  const store = {
    getWithMetadata: async (...args) => {
      const found = await real.getWithMetadata(...args);
      if (!interrupted) { interrupted = true; await save(real, now - 50); }
      return found;
    },
    setJSON: (...args) => real.setJSON(...args),
  };
  assert.equal(await save(store, now - 75), true);
  const { points } = await lib.readTeamDay(real, '2027-05-14', two);
  assert.deepEqual(points.map((p) => p[0]), [now - 100, now - 75, now - 50]);
});

test('useless points are accepted and dropped, so they cannot jam the phone', async () => {
  const now = setNow('2027-05-15T18:00:00Z');
  for (const [t, lat, lon, extra] of [[now, '', ''], [now, 999, 0], [now + 9999, 46, -113], [now, 46, -113, { accuracy: 3000 }]]) {
    const r = await send(code, t, lat, lon, extra);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).kept, false);
  }
});

test('test drives stay private and can be erased; event days cannot', async () => {
  const now = setNow('2027-01-10T18:00:00Z');
  await send(code, now - 60, 45.7, -111.2);
  assert.equal((await live(new Request('https://x/api/live?day=2027-01-10'), context)).status, 404);
  assert.equal((await publicView()).teams[0].last, null);
  assert.ok((await (await organizerCall('2027-01-10')).json()).teams[0].last);
  assert.equal((await organizerCall('2027-01-10', 'DELETE')).status, 200);
  assert.equal((await (await organizerCall('2027-01-10')).json()).teams[0].last, null);
  assert.equal((await organizerCall('2027-05-12', 'DELETE')).status, 409);
});

test('a team with nothing today stays at its last spot, and can be marked broken down', async () => {
  setNow('2027-05-15T18:00:00Z');
  const mark = (brokenDown, day = '2027-05-14') => organizer(new Request(`https://x/api/organizer?day=${day}`, {
    method: 'POST', headers: { authorization: `Bearer ${process.env.LIVE_KEY}` }, body: JSON.stringify({ team: two.no, brokenDown }),
  }), context);
  const today = async (day = '2027-05-15') => (await publicView(day)).teams[1];
  assert.equal((await today()).last.day, '2027-05-14');
  assert.deepEqual((await today()).trail, []);
  assert.equal((await today()).brokenDown, null);
  assert.equal((await mark(true)).status, 200);
  assert.equal((await today()).brokenDown, '2027-05-14');
  assert.equal((await today('2027-05-13')).brokenDown, null);
  assert.equal((await mark(true, '2027-01-10')).status, 409);
  await mark(false);
  assert.equal((await today()).brokenDown, null);
});

test('the whole event joins every day, in order, and keeps the delay', async () => {
  const now = setNow('2027-05-15T18:00:00Z');
  await send(code, now - 60, 46.9, -112.5);
  const all = await publicView();
  assert.equal(all.day, 'all');
  const team = all.teams[0];
  assert.equal(team.last.day, '2027-05-13');
  assert.ok(team.trail.length >= 2, 'days are not joined by a made-up straight line');
  assert.ok(!JSON.stringify(all).includes('46.9'));
  const mine = (await (await organizerCall('all')).json()).teams[0];
  assert.equal(mine.last.t, now - 60);
  assert.equal((await organizerCall('all', 'DELETE')).status, 409);
});

test('the organizer page needs the password', async () => {
  assert.equal((await organizerCall('2027-05-12', 'GET', 'guess')).status, 401);
});

test('days follow Montana time, not UTC', () => {
  assert.equal(math.montanaDay(RealDate.parse('2027-05-13T03:00:00Z') / 1000), '2027-05-12');
});

test('miles, gaps, jumps and waypoints', () => {
  const road = Array.from({ length: 101 }, (_, i) => [i * 60, -113, 46 + i * 0.01]);
  const segs = math.segments(math.clean(road));
  assert.ok(Math.abs(math.miles(segs) - 69.1) < 0.5);
  assert.deepEqual(math.passed(segs, [{ code: 'near', ll: [-113.003, 46.5] }, { code: 'far', ll: [-113.02, 46.5] }]), ['near']);
  assert.equal(math.simplify(road).length, 2);
  assert.equal(math.clean([[0, -113, 46], [30, -110, 46], [60, -113, 46.01]]).length, 2);
  assert.equal(math.segments([[0, -113, 46], [3600, -113, 46.5]]).length, 2);
});
