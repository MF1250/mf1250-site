// A route file (GPX) that onX, Google Earth and most map apps can open.
import { clean, segments, type Point } from './geo.ts';

const xml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function toGpx(name: string, points: Point[]): string {
  const track = segments(clean(points)).map((s) => `<trkseg>${s.map(([t, lon, lat]) =>
    `<trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"><time>${new Date(t * 1000).toISOString().replace('.000', '')}</time></trkpt>`).join('')}</trkseg>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Misfire 1250" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${xml(name)}</name>${track.join('')}</trk></gpx>\n`;
}
