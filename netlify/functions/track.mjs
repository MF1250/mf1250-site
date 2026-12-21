// Receives locations from the Traccar Client phone app, one point per request.
// The app deletes a point from the phone only after a 2xx answer, and retries anything else.
// So: 200 for points we will never want, an error for points worth sending again.
import { addPoint, isConfigured, isEventDay, json, openStore, readTeamDay, settings, teamForCode } from '../lib/live.mjs';
import { montanaDay } from '../lib/track-math.mjs';

const number = (v) => (v == null || v === '' ? NaN : Number(v));

export default async (req, context) => {
  if (!isConfigured()) return json({ error: 'Tracking is not set up yet.' }, 503);
  const params = new URL(req.url).searchParams;
  if (req.method === 'POST') {
    for (const [k, v] of new URLSearchParams(await req.text())) params.set(k, v);
  }
  const team = teamForCode(params.get('id'));
  if (!team) return json({ error: 'Unknown team code.' }, 403);

  const store = openStore(context);
  const now = Math.floor(Date.now() / 1000);

  if (req.method === 'GET' && !params.has('lat')) {
    // The team's setup page asks "is my phone connected?"
    const record = await readTeamDay(store, montanaDay(now), team);
    return json({ team: team.team, now, received: record?.received ?? null });
  }

  const t = Math.floor(number(params.get('timestamp')));
  const lat = number(params.get('lat')), lon = number(params.get('lon'));
  const accuracy = number(params.get('accuracy'));
  const usable = Math.abs(lat) <= 90 && Math.abs(lon) <= 180
    && t <= now + 300 && t > now - 14 * 86400
    && !(accuracy > 500);
  if (!usable) return json({ ok: true, kept: false });
  if (!isEventDay(montanaDay(t)) && !settings.keep_test_drives) return json({ ok: true, kept: false });

  const battery = number(params.get('batt'));
  const saved = await addPoint(store, team, [t, +lon.toFixed(5), +lat.toFixed(5)], {
    now, battery: Number.isFinite(battery) ? Math.round(battery) : null,
  });
  return saved ? json({ ok: true, kept: true }) : json({ error: 'Busy, send again.' }, 503);
};

export const config = { path: '/api/track' };
