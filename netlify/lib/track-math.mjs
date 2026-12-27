// Pure calculations on GPS points. A point is [time in seconds, longitude, latitude].

const RAD = Math.PI / 180;
const METERS_PER_MILE = 1609.344;

export const TIME_ZONE = 'America/Denver';
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

/** Montana calendar date (YYYY-MM-DD) for a time in seconds. */
export const montanaDay = (seconds) => dayFormat.format(new Date(seconds * 1000));

export function meters(a, b) {
  const h = Math.sin((b[2] - a[2]) * RAD / 2) ** 2
    + Math.cos(a[2] * RAD) * Math.cos(b[2] * RAD) * Math.sin((b[1] - a[1]) * RAD / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

/** Distance in meters from point p to the segment a-b, on a flat local projection. */
function metersToSegment(p, a, b) {
  const k = Math.cos(p[2] * RAD) * 111320;
  const ax = (a[1] - p[1]) * k, ay = (a[2] - p[2]) * 110540;
  const dx = (b[1] - p[1]) * k - ax, dy = (b[2] - p[2]) * 110540 - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** Drop GPS jumps that no car could make (over about 130 mph) and jitter while parked. */
export function clean(points) {
  const out = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last) {
      const d = meters(last, p);
      if (d < 40) continue;
      if (d > 500 && d / Math.max(1, p[0] - last[0]) > 58) continue;
    }
    out.push(p);
  }
  return out;
}

/** Split where the phone recorded nothing for a while, so we never draw a made-up straight line. */
export function segments(points) {
  const out = [];
  for (const p of points) {
    const seg = out[out.length - 1], last = seg?.[seg.length - 1];
    if (last && !(p[0] - last[0] > 600 && meters(last, p) > 3000)) seg.push(p);
    else out.push([p]);
  }
  return out;
}

export const miles = (segs) =>
  segs.reduce((sum, s) => sum + s.slice(1).reduce((m, p, i) => m + meters(s[i], p), 0), 0) / METERS_PER_MILE;

/** Douglas-Peucker: fewer points, same shape to within `tolerance` meters. */
export function simplify(points, tolerance = 20) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop();
    let worst = tolerance, at = -1;
    for (let k = i + 1; k < j; k++) {
      const d = metersToSegment(points[k], points[i], points[j]);
      if (d > worst) { worst = d; at = k; }
    }
    if (at > 0) { keep[at] = 1; stack.push([i, at], [at, j]); }
  }
  return points.filter((_, k) => keep[k]);
}

/** Codes of the places whose location the track passed within `radius` meters of. */
export function passed(segs, places, radius = 400) {
  return places.filter(({ ll }) => {
    const p = [0, ll[0], ll[1]];
    return segs.some((s) => s.length === 1
      ? meters(s[0], p) <= radius
      : s.slice(1).some((b, i) => metersToSegment(p, s[i], b) <= radius));
  }).map((w) => w.code);
}
