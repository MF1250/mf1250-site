// Organizer view: no delay, any day including test drives, plus each team's private code.
// POST { team: number, brokenDown: true | false } marks a team as broken down, or back in.
import { dayView, deleteDay, eventDays, isConfigured, isEventDay, isOrganizer, json, markBrokenDown, openStore, settings, teams, WHOLE_EVENT } from '../lib/live.mjs';
import { montanaDay } from '../lib/track-math.mjs';

export default async (req, context) => {
  if (!isConfigured()) return json({ error: 'LIVE_KEY is not set in Netlify yet, or is shorter than 12 characters.' }, 503);
  if (!isOrganizer(req)) return json({ error: 'That password is not right.' }, 401);

  const now = Math.floor(Date.now() / 1000);
  const today = montanaDay(now);
  const day = new URL(req.url).searchParams.get('day') || today;
  if (day !== WHOLE_EVENT && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return json({ error: 'Bad date.' }, 400);
  const store = openStore(context);

  if (req.method === 'DELETE') {
    if (day === WHOLE_EVENT || isEventDay(day)) return json({ error: 'Event days cannot be erased here.' }, 409);
    await deleteDay(store, day);
    return json({ ok: true });
  }
  if (req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const team = teams.find((t) => t.no === body.team);
    if (!team || typeof body.brokenDown !== 'boolean') return json({ error: 'Unknown team.' }, 400);
    if (body.brokenDown && !isEventDay(day)) return json({ error: 'Pick the event day it broke down first.' }, 409);
    await markBrokenDown(store, team, body.brokenDown ? day : null);
    return json({ ok: true });
  }
  const view = await dayView(store, day, now, { organizer: true });
  return json({ ...view, now, today, delay: 0, publicDelay: settings.delay_minutes, days: eventDays, started: true });
};

export const config = { path: '/api/organizer', method: ['GET', 'POST', 'DELETE'] };
