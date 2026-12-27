// Runs the iPhone app's three functions against Netlify's own local Blobs server.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { BlobsServer } from '@netlify/blobs/server';

process.env.LIVE_KEY = 'a-test-password-only';
const lib = await import('../netlify/lib/live.mjs');
const teamFn = (await import('../netlify/functions/app-team.mjs')).default;
const feedFn = (await import('../netlify/functions/app-feed.mjs')).default;
const orgFn = (await import('../netlify/functions/app-organizer.mjs')).default;
const live = (await import('../netlify/functions/live.mjs')).default;

const context = { deploy: { context: 'dev' } };
const directory = mkdtempSync(join(tmpdir(), 'blobs-'));
const server = new BlobsServer({ directory, token: 'test' });
const RealDate = Date;
const setNow = (iso) => { const t = RealDate.parse(iso); Date.now = () => t; return t / 1000; };

before(async () => {
  const { port } = await server.start();
  const url = `http://localhost:${port}`;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, token: 'test', siteID: 'site' })).toString('base64');
});
after(async () => { await server.stop(); rmSync(directory, { recursive: true, force: true }); });

const [one, two] = lib.teams;
const code = lib.appCode(one);
const call = (fn, path, key, body) => fn(new Request(`https://x${path}`, {
  method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: key ? { authorization: `Bearer ${key}` } : {},
}), context);
const team = (body, key = code) => call(teamFn, '/api/app/team', key, body);
const org = (body, key = process.env.LIVE_KEY) => call(orgFn, '/api/app/organizer', key, body);
const feed = async (key) => (await call(feedFn, `/api/app/feed${key ? '?team=1' : ''}`, key)).json();

test('codes are short, different for each team, and forgiving to type', async () => {
  assert.match(code, /^[2-9A-HJKMNP-Z]{8}$/);
  assert.notEqual(code, lib.appCode(two));
  const typed = `${code.slice(0, 4).toLowerCase()} - ${code.slice(4)}`;
  assert.equal((await (await team({ action: 'join' }, typed)).json()).team.slug, one.slug);
  assert.equal((await team({ action: 'join' }, 'WRNGCODE')).status, 403);
  assert.equal((await team({ action: 'join' }, '')).status, 403);
});

test('a batch of saved points lands on the map once, in order, after the delay', async () => {
  const now = setNow('2027-05-12T20:00:00Z');
  const points = [[now - 3600, -111.2, 45.7, 8], [now - 4000, -111.1, 45.7, 8], [now - 60, -111.9, 45.8, 8], [now - 50, -111.9, 45.8, 5000], ['x', null, 9, 1]];
  assert.deepEqual(await (await team({ action: 'track', points, battery: 80.6 })).json(), { ok: true, kept: 3 });
  assert.equal((await team({ action: 'track', points })).status, 200);
  const record = await lib.readTeamDay(lib.openStore(context), '2027-05-12', one);
  assert.deepEqual(record.points.map((p) => p[0]), [now - 4000, now - 3600, now - 60]);
  assert.equal(record.battery, 81);
  const seen = (await (await live(new Request('https://x/api/live?day=2027-05-12'), context)).json()).teams[0];
  assert.equal(seen.last.t, now - 3600);
});

test('a batch that crosses midnight in Montana is filed under both days', async () => {
  const now = setNow('2027-05-14T06:10:00Z');
  await team({ action: 'track', points: [[now - 900, -113, 46, 5], [now - 60, -113.1, 46, 5]] });
  const store = lib.openStore(context);
  assert.equal((await lib.readTeamDay(store, '2027-05-13', one)).points.length, 1);
  assert.equal((await lib.readTeamDay(store, '2027-05-14', one)).points.length, 1);
});

test('two phones sending at once both get saved', async () => {
  const now = setNow('2027-05-15T18:00:00Z');
  const batch = (from) => Array.from({ length: 50 }, (_, i) => [now - from + i * 2, -112 - i / 1000, 46]);
  const real = lib.openStore(context);
  // Netlify's local server does not lock writes, so slip the second phone's batch in between this
  // phone's read and its write, exactly where a real collision would happen.
  let collided = false;
  const store = {
    getWithMetadata: async (...args) => {
      const found = await real.getWithMetadata(...args);
      if (!collided) { collided = true; await lib.addPoints(real, one, batch(1001), { now }); }
      return found;
    },
    setJSON: (...args) => real.setJSON(...args),
  };
  assert.equal(await lib.addPoints(store, one, batch(2000), { now }), true);
  assert.equal((await lib.readTeamDay(real, '2027-05-15', one)).points.length, 100);
});

test('alerts for teams never reach the public', async () => {
  await org({ action: 'alert', text: ' Camp is   open ', to: 'everyone' });
  await org({ action: 'alert', text: 'Briefing at 7', to: 'teams' });
  assert.deepEqual((await feed()).alerts.map((a) => a.text), ['Camp is open']);
  const all = (await feed(code)).alerts;
  assert.deepEqual(all.map((a) => a.text), ['Briefing at 7', 'Camp is open']);
  assert.equal((await call(feedFn, '/api/app/feed?team=1', 'WRNGCODE')).status, 403);
  assert.equal((await org({ action: 'alert', text: '  ' })).status, 400);
  await org({ action: 'remove-alert', id: all[1].id });
  assert.equal((await feed()).alerts.length, 0);
});

test('standings are posted one stage at a time and can be corrected', async () => {
  await org({ action: 'standings', stage: 1, points: { [one.slug]: 1100, [two.slug]: '980.5' } });
  await org({ action: 'standings', stage: 2, points: { [one.slug]: 500, [two.slug]: '' } });
  await org({ action: 'standings', stage: 1, points: { [one.slug]: 1200, [two.slug]: 980.5 }, final: true });
  const s = (await feed()).standings;
  assert.deepEqual(s.stages, { 1: { [one.slug]: 1200, [two.slug]: 980.5 }, 2: { [one.slug]: 500 } });
  assert.equal(s.final, true);
  assert.equal((await org({ action: 'standings', stage: 9, points: {} })).status, 400);
  assert.equal((await org({ action: 'standings', stage: 1, points: { nobody: 5 } })).status, 400);
  assert.equal((await org({ action: 'standings', stage: 1, points: { [one.slug]: 'lots' } })).status, 400);
});

test('car trouble goes to organizers only, and late old reports change nothing', async () => {
  const now = setNow('2027-05-14T20:00:00Z');
  await team({ action: 'trouble', plan: 'help', note: 'Water pump', ll: [-115.1, 47.6], t: now - 10 });
  await team({ action: 'trouble', plan: 'fixing', t: now - 500 });
  const report = (await (await org()).json()).trouble[one.slug];
  assert.deepEqual([report.plan, report.note, report.ll], ['help', 'Water pump', [-115.1, 47.6]]);
  assert.ok(!JSON.stringify([await feed(), await feed(code)]).includes('Water pump'));
  await team({ action: 'rolling', t: now - 300 });
  assert.ok((await (await org()).json()).trouble[one.slug]);
  await team({ action: 'rolling', t: now });
  assert.deepEqual((await (await org()).json()).trouble, {});
  assert.equal((await team({ action: 'trouble', plan: 'dance' })).status, 400);
});

test('the organizer side needs the password, and a team code is not one', async () => {
  assert.equal((await org(undefined, 'nope')).status, 401);
  assert.equal((await org({ action: 'alert', text: 'x' }, code)).status, 401);
  assert.equal((await (await org()).json()).codes[one.slug], code);
});
