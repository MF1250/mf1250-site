// A team's phone talks here: signing in, sending its route, and reporting car trouble.
// The phone deletes nothing until it gets a 200, and sends again after anything else.
import { clearTrouble, reportTrouble } from '../lib/app.mjs';
import { addPoints, isConfigured, isUsablePoint, json, openStore, teamForAppCode } from '../lib/live.mjs';

const MAX_POINTS = 1000;

export default async (req, context) => {
  if (!isConfigured()) return json({ error: 'Team sign-in is not set up yet.' }, 503);
  const team = teamForAppCode((req.headers.get('authorization') ?? '').replace(/^Bearer /, ''));
  if (!team) return json({ error: 'That team code is not right.' }, 403);

  const body = await req.json().catch(() => null);
  const now = Math.floor(Date.now() / 1000);
  const store = openStore(context);
  let result;
  switch (body?.action) {
    case 'join':
      return json({ team: { no: team.no, slug: team.slug, team: team.team, vehicle: team.vehicle } });
    case 'track': {
      if (!Array.isArray(body.points) || body.points.length > MAX_POINTS) return json({ error: 'Send up to 1,000 points at a time.' }, 400);
      const points = body.points.filter(Array.isArray).map(([t, lon, lat, accuracy]) => [Math.floor(t), lon, lat, accuracy])
        .filter(([t, lon, lat, accuracy]) => isUsablePoint(t, lat, lon, accuracy, now))
        .map(([t, lon, lat]) => [t, +lon.toFixed(5), +lat.toFixed(5)]);
      const battery = Number.isFinite(body.battery) ? Math.round(body.battery) : null;
      result = await addPoints(store, team, points, { battery, now }) && { ok: true, kept: points.length };
      break;
    }
    case 'trouble': result = await reportTrouble(store, team, body, now); break;
    case 'rolling': result = await clearTrouble(store, team, Number(body.t) || now); break;
    default: return json({ error: 'Unknown request.' }, 400);
  }
  if (!result) return json({ error: 'Busy, send again.' }, 503);
  return json(result, result.error ? 400 : 200);
};

export const config = { path: '/api/app/team', method: 'POST' };
