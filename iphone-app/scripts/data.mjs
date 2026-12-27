// Fills src/generated/ from the website's own content, so the app and the site always say the same thing.
//   content.json  words and places the app ships with (it checks mf1250.com for newer ones)
//   demo.json     the example day: made-up teams on real roads, from the live map's example
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { simplify } from '../../netlify/lib/track-math.mjs';

const root = new URL('../../', import.meta.url), out = new URL('iphone-app/src/generated/', root);
mkdirSync(out, { recursive: true });
execFileSync('python3', ['build.py'], { cwd: root });
copyFileSync(new URL('_site/app/content.json', root), new URL('content.json', out));

const demo = JSON.parse(readFileSync(new URL('static/live/demo.json', root)));
const { places } = JSON.parse(readFileSync(new URL('content.json', out)));
const short = (trail, meters) => trail.map((s) => simplify(s.map((p) => [0, ...p]), meters).map((p) => [+p[1].toFixed(4), +p[2].toFixed(4)]));
const days = demo.days.map((d) => d.date);
const DIRT = [0.72, 0.7, 0.4, 0.5, 0.55, 0.45, 0.68, 0.74, 0.42, 0.61];
const worth = (t) => Math.round(t.passed.reduce((n, c) => n + (places.find((w) => w.code === c)?.points ?? 0), 0)
  + Math.min(300, t.miles) * (0.5 + DIRT[t.no - 1] / 2));
const view = (day) => demo.views[day].teams;
writeFileSync(new URL('demo.json', out), JSON.stringify({
  now: demo.now, today: demo.today,
  teams: view('all').map((t, i) => ({
    no: t.no, slug: `example-team-${t.no}`, team: t.team, vehicle: t.vehicle, last: t.last, brokenDown: t.brokenDown,
    passed: t.passed, trails: Object.fromEntries(days.filter((d) => view(d)[i].trail.length).map((d) => [d, short(view(d)[i].trail, t.no === 1 && d === demo.today ? 15 : 60)])),
  })),
  stages: Object.fromEntries([0, 1].map((i) => [i + 1, Object.fromEntries(view(days[i]).filter((t) => !t.last.day).map((t) => [`example-team-${t.no}`, worth(t)]))])),
}));
console.log('content and example day are up to date');
