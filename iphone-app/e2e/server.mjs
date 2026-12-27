// A stand-in for mf1250.com that runs the site's real server code against throwaway storage.
//   node iphone-app/e2e/server.mjs     (npm ci in the repository's root folder first)
// Team 1's code is printed at the start. /points lists every point the app has sent.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LIVE_KEY = 'test-password-123'; // Only this stand-in uses it.

const { BlobsServer } = await import('@netlify/blobs/server');
const blobs = new BlobsServer({ directory: fs.mkdtempSync(path.join(os.tmpdir(), 'misfire-')), token: 'test' });
const { port } = await blobs.start(), edgeURL = `http://localhost:${port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL, uncachedEdgeURL: edgeURL, token: 'test', siteID: 'test' })).toString('base64');

const pages = {};
for (const name of ['live', 'organizer', 'track', 'app-feed', 'app-team', 'app-organizer']) {
  const { default: run, config } = await import(path.join(root, `netlify/functions/${name}.mjs`));
  pages[config.path] = run;
}
const { appCode, teams } = await import(path.join(root, 'netlify/lib/live.mjs'));

const points = [];
http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/points') return res.end(JSON.stringify(points));
  if (!pages[pathname]) return res.writeHead(404).end();
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const answer = await pages[pathname](new Request(`http://x${req.url}`, { method: req.method, headers: req.headers, body }), { deploy: { context: 'dev' } });
  if (answer.ok && pathname === '/api/app/team') points.push(...(JSON.parse(body).points ?? []));
  res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
}).listen(Number(process.env.PORT) || 4100, () => console.log(appCode(teams[0])));
