// Makes the clickable browser version of the app, for showing people. It uses no server.
//   node mockup/build.mjs [folder]
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const here = import.meta.dirname, out = path.resolve(process.argv[2] ?? path.join(here, '../dist')), made = mkdtempSync(path.join(tmpdir(), 'mockup-'));
execFileSync('npx', ['expo', 'export', '-p', 'web', '--clear', '--output-dir', made], { cwd: path.join(here, '..'), stdio: 'inherit', env: { ...process.env, CI: '1', EXPO_PUBLIC_MOCKUP: '1' } });
mkdirSync(path.join(out, 'files'), { recursive: true });

// Expo expects to sit at the root of a site. This has to work from any folder, so every file gets a
// plain name in files/, and the code looks for them next to the page.
const plain = (file) => `files/${path.basename(file).replace(/[^\w.-]/g, '')}`;
const links = (text) => text.replace(/"(\/(?:_expo|assets)\/[^"]+)"/g, (_, file) => `(here+"${plain(file)}")`);
for (const { name, parentPath } of readdirSync(made, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())) {
  const file = path.join(parentPath, name);
  if (!/^\/(_expo|assets)\//.test(file.slice(made.length))) continue;
  if (name.endsWith('.js')) writeFileSync(path.join(out, plain(file)), links(readFileSync(file, 'utf8')));
  else if (!name.endsWith('.pack')) cpSync(file, path.join(out, plain(file)));
}
// The saved map, cut into text files. The app fetches the ones it needs.
const map = readFileSync(path.join(here, '../assets/map/basemap.pack')), size = 1_500_000;
for (let n = 0; n * size < map.length; n++) writeFileSync(path.join(out, `files/map-${n}.json`), JSON.stringify([map.subarray(n * size, (n + 1) * size).toString('base64')]));

const start = `<script>
  var here = new URL('.', location.href).href;
  var mapParts = { size: ${size}, of: (n) => here + 'files/map-' + n + '.json' };
  // Some viewers don't let a page change its address. The app works without that.
  for (const name of ['pushState', 'replaceState']) {
    const change = history[name];
    history[name] = function (state, title, url) {
      try { change.call(this, state, title, url); } catch { try { change.call(this, state, title); } catch {} }
    };
  }
  document.head.append(Object.assign(document.createElement('base'), { href: here }));
  history.replaceState(null, '', '/');
</script>
<style>* { scrollbar-width: none; } *::-webkit-scrollbar { display: none; }</style>`;
const page = readFileSync(path.join(made, 'index.html'), 'utf8')
  .replace('<head>', `<head>${start}`).replace(/<link rel="icon"[^>]*>/, '')
  .replace(/src="(\/_expo\/[^"]+)"/g, (_, file) => `src="${plain(file)}"`);
writeFileSync(path.join(out, 'app.html'), page);
cpSync(path.join(here, 'index.html'), path.join(out, 'index.html'));
for (const cut of ['Regular', 'Bold']) cpSync(path.join(here, `../assets/fonts/Archivo-${cut}.ttf`), path.join(out, `files/${cut.toLowerCase()}.ttf`));
