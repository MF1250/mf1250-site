// Moves the simulated iPhone along Highway 200 and the Flathead River road, near Plains and Paradise,
// at about 55 mph. It turns around at each end, so the drive lasts as long as the test does.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile), SPEED = 25; // meters a second
const road = [[47.4602, -114.8829], [47.4403, -114.8562], [47.4169, -114.826], [47.3906, -114.8013], [47.3701, -114.7702], [47.3482, -114.7208], [47.331, -114.6701], [47.3207, -114.5903]];
const meters = (a, b) => Math.hypot((b[0] - a[0]) * 110540, (b[1] - a[1]) * 111320 * Math.cos((a[0] * Math.PI) / 180));
const legs = road.slice(1).map((to, i) => ({ from: road[i], to, long: meters(road[i], to) }));
const total = legs.reduce((sum, l) => sum + l.long, 0), began = Date.now();

function placeAfter(driven) {
  let left = driven % (2 * total);
  if (left > total) left = 2 * total - left;
  for (const { from, to, long } of legs) {
    if (left <= long) return from.map((v, i) => (v + ((to[i] - v) * left) / long).toFixed(6));
    left -= long;
  }
  return road.at(-1);
}

for (;;) {
  const next = new Promise((r) => setTimeout(r, 2000));
  await run('xcrun', ['simctl', 'location', 'booted', 'set', placeAfter(((Date.now() - began) / 1000) * SPEED).join(',')])
    .catch((e) => console.log('Could not move the phone:', e.message));
  await next;
}
