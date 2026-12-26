// Makes assets/map/basemap.pack: the map that works with no signal. It holds the event area down to
// town streets and main forest roads, plus the back roads right around every Hideout and waypoint.
// Data: OpenStreetMap through OpenFreeMap, and AWS Terrain Tiles. Only what the map draws is kept.
//
//   npm install --no-save @mapbox/vector-tile pbf vt-pbf && node map/build-pack.mjs
//
// Run it again now and then (it takes a minute) to pick up road changes.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import vtpbf from 'vt-pbf';

const root = new URL('../', import.meta.url);
const plan = JSON.parse(readFileSync(new URL('../static/planner/event-plan.json', root)));
const AREA = [-116.1, 44.35, -110.6, 48.75];
const REGION_ZOOMS = [5, 12], CLOSE_ZOOMS = [13, 13], DEM_ZOOMS = [5, 8];
const HQ = [-111.1868, 45.72657];

const KEEP = {
  landcover: { props: ['class'], when: (p) => ['wood', 'rock', 'ice'].includes(p.class) },
  park: { props: [] }, water: { props: [] }, waterway: { props: [] },
  boundary: { props: ['admin_level', 'maritime'], when: (p) => p.admin_level <= 4 },
  transportation: { props: ['class', 'surface'], when: (p) => !['path', 'rail', 'transit', 'aerialway', 'ferry', 'pier'].includes(p.class) },
  transportation_name: { props: ['name', 'ref', 'class'] },
  mountain_peak: { props: ['name', 'ele_ft'] },
  place: { props: ['class', 'name'] },
};

const at = ([lon, lat], z) => {
  const n = 2 ** z, r = lat * Math.PI / 180;
  return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)];
};
function* box(w, s, e, n, z) {
  const [x0, y0] = at([w, n], z), [x1, y1] = at([e, s], z);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) yield [z, x, y];
}
const vector = new Map(), dem = new Map();
const want = (map, list) => { for (const t of list) map.set(t.join('/'), t); };
for (let z = REGION_ZOOMS[0]; z <= REGION_ZOOMS[1]; z++) want(vector, box(...AREA, z));
for (let z = CLOSE_ZOOMS[0]; z <= CLOSE_ZOOMS[1]; z++) {
  for (const ll of [HQ, ...plan.waypoints.map((w) => w.ll)]) {
    const [x, y] = at(ll, z);
    want(vector, [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [z, x + dx, y + dy])));
  }
}
for (let z = DEM_ZOOMS[0]; z <= DEM_ZOOMS[1]; z++) want(dem, box(...AREA, z));

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url);
      if (r.status === 404 || r.status === 204) return null;
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (i > 4) throw e; await new Promise((d) => setTimeout(d, 500 * 2 ** i)); }
  }
}

function slim(buffer) {
  const tile = new VectorTile(new PbfReader(buffer));
  const layers = {};
  for (const [name, rule] of Object.entries(KEEP)) {
    const layer = tile.layers[name];
    if (!layer) continue;
    const features = [];
    for (let i = 0; i < layer.length; i++) {
      const f = layer.feature(i);
      if (rule.when && !rule.when(f.properties)) continue;
      const properties = Object.fromEntries(rule.props.filter((k) => f.properties[k] != null).map((k) => [k, f.properties[k]]));
      const geometry = f.loadGeometry();
      features.push({ id: undefined, type: f.type, properties, loadGeometry: () => geometry });
    }
    if (features.length) layers[name] = { version: 2, name, extent: layer.extent, length: features.length, feature: (i) => features[i] };
  }
  return Buffer.from(vtpbf.fromVectorTileJs({ layers }));
}

const template = (await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0];
const jobs = [
  ...[...vector.values()].map(([z, x, y]) => [`omt/${z}/${x}/${y}`, template.replace('{z}', z).replace('{x}', x).replace('{y}', y), (b) => gzipSync(slim(b), { level: 9 })]),
  ...[...dem.values()].map(([z, x, y]) => [`dem/${z}/${x}/${y}`, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`, (b) => b]),
  ...['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic'].flatMap((f) => ['0-255', '256-511', '8192-8447'].map((r) => [`font/${f}/${r}`, `https://tiles.openfreemap.org/fonts/${encodeURIComponent(f)}/${r}.pbf`, (b) => gzipSync(b, { level: 9 })])),
];
const out = new Map();
let next = 0;
await Promise.all(Array.from({ length: 32 }, async () => {
  while (next < jobs.length) {
    const [key, url, pack] = jobs[next++];
    const data = await get(url);
    if (data) out.set(key, pack(data));
  }
}));

// The file: 4 bytes for the length of the index, the index ({ key: [start, length] }), then the tiles.
const index = {};
const parts = [];
let start = 0;
for (const [key] of jobs) {
  const b = out.get(key);
  if (!b) continue;
  index[key] = [start, b.length]; start += b.length; parts.push(b);
}
const head = Buffer.from(JSON.stringify(index));
const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
mkdirSync(new URL('assets/map/', root), { recursive: true });
writeFileSync(new URL('assets/map/basemap.pack', root), Buffer.concat([size, head, ...parts]));
const total = (p) => (Object.entries(index).filter(([k]) => k.startsWith(p)).reduce((n, [, v]) => n + v[1], 0) / 1e6).toFixed(2);
console.log(`${Object.keys(index).length} pieces. Roads ${total('omt')} MB (z11 ${total('omt/11/')}, z12 ${total('omt/12/')}, z13 ${total('omt/13/')}), terrain ${total('dem')} MB, lettering ${total('font')} MB`);
