// The organizers' side of the iPhone app: alerts, standings, car trouble and team codes.
import { addAlert, clearTrouble, feed, readTrouble, removeAlert, setStage } from '../lib/app.mjs';
import { appCode, isConfigured, isOrganizer, json, openStore, teams } from '../lib/live.mjs';

export default async (req, context) => {
  if (!isConfigured()) return json({ error: 'LIVE_KEY is not set in Netlify yet, or is shorter than 12 characters.' }, 503);
  if (!isOrganizer(req)) return json({ error: 'That password is not right.' }, 401);
  const store = openStore(context);
  const now = Math.floor(Date.now() / 1000);

  if (req.method === 'GET') {
    const [all, trouble] = await Promise.all([feed(store, { forTeams: true }), readTrouble(store)]);
    return json({ now, ...all, trouble, codes: Object.fromEntries(teams.map((t) => [t.slug, appCode(t)])) });
  }
  const body = await req.json().catch(() => null);
  let result;
  switch (body?.action) {
    case 'alert': result = await addAlert(store, body, now); break;
    case 'remove-alert': result = await removeAlert(store, body.id); break;
    case 'standings': result = await setStage(store, body, now); break;
    case 'clear-trouble': {
      const team = teams.find((t) => t.slug === body.team);
      result = team ? await clearTrouble(store, team, Number(body.t) || now) : { error: 'Unknown team.' };
      break;
    }
    default: result = { error: 'Unknown request.' };
  }
  if (!result) return json({ error: 'Busy, send again.' }, 503);
  return json(result, result.error ? 400 : 200);
};

export const config = { path: '/api/app/organizer', method: ['GET', 'POST'] };
