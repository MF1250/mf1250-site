// Plain calculations on GPS points. A point is [time in seconds, longitude, latitude].
// clean, segments and simplify match netlify/lib/track-math.mjs, so a route looks the same here and
// on the website. tests/geo.test.ts checks that they still agree.

export type Point = [t: number, lon: number, lat: number];
export type LonLat = [lon: number, lat: number];

const RAD = Math.PI / 180;

export function meters(a: Point, b: Point): number {
  const h = Math.sin(((b[2] - a[2]) * RAD) / 2) ** 2
    + Math.cos(a[2] * RAD) * Math.cos(b[2] * RAD) * Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

/** Meters from p to the line between a and b, on a flat local projection. */
export function metersToLine(p: Point, a: Point, b: Point): number {
  const k = Math.cos(p[2] * RAD) * 111320;
  const ax = (a[1] - p[1]) * k, ay = (a[2] - p[2]) * 110540;
  const dx = (b[1] - p[1]) * k - ax, dy = (b[2] - p[2]) * 110540 - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/** Drop jumps no car could make (over about 130 mph) and jitter while parked. */
export function clean(points: Point[]): Point[] {
  const out: Point[] = [];
  for (const p of points) {
    const last = out.at(-1);
    if (last) {
      const d = meters(last, p);
      if (d < 40) continue;
      if (d > 500 && d / Math.max(1, p[0] - last[0]) > 58) continue;
    }
    out.push(p);
  }
  return out;
}

/** Split where nothing was recorded for a while, so the map never draws a made-up straight line. */
export function segments(points: Point[]): Point[][] {
  const out: Point[][] = [];
  for (const p of points) {
    const seg = out.at(-1), last = seg?.at(-1);
    if (seg && last && !(p[0] - last[0] > 600 && meters(last, p) > 3000)) seg.push(p);
    else out.push([p]);
  }
  return out;
}

/** Fewer points, same shape to within `tolerance` meters. */
export function simplify(points: Point[], tolerance = 20): Point[] {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop()!;
    let worst = tolerance, at = -1;
    for (let k = i + 1; k < j; k++) {
      const d = metersToLine(points[k]!, points[i]!, points[j]!);
      if (d > worst) { worst = d; at = k; }
    }
    if (at > 0) { keep[at] = 1; stack.push([i, at], [at, j]); }
  }
  return points.filter((_, k) => keep[k]);
}

/** A recorded day, ready to draw. */
export const toLines = (points: Point[], tolerance = 12): LonLat[][] =>
  segments(clean(points)).map((s) => simplify(s, tolerance).map((p): LonLat => [p[1], p[2]]));

/** When the route first came within `radius` meters of a place, or null. */
export function reachedAt(points: Point[], ll: LonLat, radius = 400): number | null {
  const place: Point = [0, ll[0], ll[1]];
  for (const seg of segments(clean(points))) {
    if (meters(seg[0]!, place) <= radius) return seg[0]![0];
    for (let i = 1; i < seg.length; i++) {
      if (metersToLine(place, seg[i - 1]!, seg[i]!) <= radius) return seg[i]![0];
    }
  }
  return null;
}

const heading = (a: Point, b: Point) =>
  Math.atan2((b[1] - a[1]) * Math.cos(a[2] * RAD), b[2] - a[2]) / RAD;

/**
 * The phone keeps every point, but only sends the ones the shared map needs: one about every
 * 20 seconds, plus turns, so corners stay on the road. That keeps a day small on weak signal.
 */
export function worthSending(sent: Point | null, previous: Point | null, p: Point): boolean {
  if (!sent) return true;
  const moved = meters(sent, p), waited = p[0] - sent[0];
  if (moved < 40) return waited >= 300;
  if (waited >= 20) return true;
  // A turn needs a point in between to measure from.
  if (!previous || previous[0] <= sent[0] || moved < 60 || meters(previous, p) < 10) return false;
  const turn = Math.abs(((heading(previous, p) - heading(sent, previous) + 540) % 360) - 180);
  return turn > 25;
}
