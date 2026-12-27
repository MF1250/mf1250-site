import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-ignore plain JavaScript from the website's server code
import * as server from '../../netlify/lib/track-math.mjs';
import { clean, metersToLine, meters, reachedAt, segments, simplify, toLines, worthSending, type Point } from '../src/lib/geo.ts';
import { clock, montanaDay, phaseOf, when } from '../src/lib/time.ts';

/** A winding drive: a point every 2 seconds at about 45 mph. */
const drive = (n: number, t0 = 1810300000): Point[] => {
  let lon = -113, lat = 46, dir = 0;
  return Array.from({ length: n }, (_, i) => {
    dir += Math.sin(i / 17) * 0.12;
    lon += Math.sin(dir) * 0.00052; lat += Math.cos(dir) * 0.00036;
    return [t0 + i * 2, +lon.toFixed(6), +lat.toFixed(6)];
  });
};

test('routes come out the same here and on the website', () => {
  const messy = drive(3000);
  messy.splice(500, 0, [messy[500]![0] - 1, -110, 44]);
  messy.splice(2000, 400);
  const later = messy.map((p, i): Point => (i > 1999 ? [p[0] + 900, p[1], p[2]] : p));
  assert.deepEqual(clean(later), server.clean(later));
  assert.deepEqual(segments(clean(later)), server.segments(server.clean(later)));
  assert.deepEqual(simplify(clean(later), 20), server.simplify(server.clean(later), 20));
});

test('a gap in recording is never joined with a straight line', () => {
  const a = drive(100), b = drive(100, a.at(-1)![0] + 3600).map((p): Point => [p[0], p[1] + 0.5, p[2]]);
  assert.equal(toLines([...a, ...b]).length, 2);
});

test('sending is thinned a lot, but corners stay on the road', () => {
  const full = drive(5000), sent: Point[] = [];
  full.forEach((p, i) => { if (worthSending(sent.at(-1) ?? null, full[i - 1] ?? null, p)) sent.push(p); });
  assert.ok(sent.length < full.length / 4, `${sent.length} of ${full.length}`);
  const off = Math.max(...full.filter((p) => p[0] < sent.at(-1)![0]).map((p) => {
    const k = sent.findIndex((s) => s[0] >= p[0]);
    return k < 1 ? 0 : metersToLine(p, sent[k - 1]!, sent[k]!);
  }));
  assert.ok(off < 60, `${off} m off`);
});

test('a straight road sends one point about every 20 seconds, even when the GPS is slow', () => {
  const road = Array.from({ length: 300 }, (_, i): Point => [1810300000 + i * 4, -114 + i * 0.0013, 47]);
  const sent: Point[] = [];
  road.forEach((p, i) => { if (worthSending(sent.at(-1) ?? null, road[i - 1] ?? null, p)) sent.push(p); });
  assert.equal(sent.length, 60);
});

test('a parked car sends one point every five minutes', () => {
  const parked = Array.from({ length: 600 }, (_, i): Point => [1810300000 + i * 5, -113 + (i % 3) * 1e-5, 46]);
  const sent: Point[] = [];
  parked.forEach((p, i) => { if (worthSending(sent.at(-1) ?? null, parked[i - 1] ?? null, p)) sent.push(p); });
  assert.equal(sent.length, 10);
});

test('a waypoint counts as reached when the route passes by, with the time', () => {
  const d = drive(1000), p = d[600]!;
  const t = reachedAt(d, [p[1], p[2]]);
  assert.ok(t && t <= p[0]);
  assert.ok(meters(d.find((q) => q[0] === t)!, p) < 450);
  assert.equal(reachedAt(d, [-110, 44]), null);
  assert.equal(reachedAt([], [-110, 44]), null);
});

test('the event runs on Montana days', () => {
  const days = ['2027-05-12', '2027-05-13', '2027-05-14', '2027-05-15'].map((date, i) => ({ date, label: `Day ${i + 1}`, number: i + 1 }));
  const at = (iso: string) => Date.parse(iso) / 1000;
  assert.deepEqual(phaseOf(at('2026-12-26T18:00:00Z'), days), { kind: 'before', days: 137, first: days[0] });
  assert.equal(phaseOf(at('2027-05-12T05:59:00Z'), days).kind, 'before');
  assert.deepEqual(phaseOf(at('2027-05-12T06:01:00Z'), days), { kind: 'during', day: days[0] });
  assert.deepEqual(phaseOf(at('2027-05-16T05:59:00Z'), days), { kind: 'during', day: days[3] });
  assert.equal(phaseOf(at('2027-05-16T06:01:00Z'), days).kind, 'after');
  assert.equal(montanaDay(at('2027-05-14T03:00:00Z')), '2027-05-13');
  assert.equal(clock(at('2027-05-14T20:14:00Z')), '2:14 PM');
  assert.equal(when(at('2027-05-14T03:30:00Z'), at('2027-05-14T20:14:00Z')), 'Yesterday, 9:30 PM');
});
