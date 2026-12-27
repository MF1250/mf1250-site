// Puts the map page together (map code, look, styles) as one text file the app can load with no signal.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const script = (s) => `<script>${s.replace(/<\/script/gi, '<\\/script')}</script>`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>${read('../static/planner/vendor/maplibre-gl.css')}${read('map/page.css')}</style></head><body><div id="map"></div>
${['../static/planner/vendor/maplibre-gl.js', '../static/planner/vendor/maplibre-contour.min.js', '../static/live/map-style.js', 'map/page.js'].map((p) => script(read(p))).join('\n')}
</body></html>`;
mkdirSync(new URL('src/generated/', root), { recursive: true });
writeFileSync(new URL('src/generated/map-page.ts', root), `// Made by map/build-page.mjs. Change the files in map/ instead.\nexport default ${JSON.stringify(html).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};\n`);
console.log(`map page: ${(html.length / 1e6).toFixed(2)} MB`);
