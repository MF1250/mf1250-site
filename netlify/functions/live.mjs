// What the public map shows. The delay is applied here, so nobody can get around it in a browser.
import { dayView, eventDays, isEventDay, json, openStore, settings, WHOLE_EVENT } from '../lib/live.mjs';
import { montanaDay } from '../lib/track-math.mjs';

export default async (req, context) => {
  const now = Math.floor(Date.now() / 1000);
  const today = montanaDay(now);
  const day = new URL(req.url).searchParams.get('day') || WHOLE_EVENT;
  if (day !== WHOLE_EVENT && !isEventDay(day)) return json({ error: 'Not an event day.' }, 404);

  const delay = Math.max(0, Number(settings.delay_minutes) || 0);
  const view = await dayView(openStore(context), day, now - delay * 60);
  return json({ ...view, now, today, delay, days: eventDays, started: eventDays[0].date <= today }, 200, {
    // Everyone watching shares one answer for 20 seconds, so a crowd costs the same as one viewer.
    'cache-control': 'public, max-age=0, must-revalidate',
    'netlify-cdn-cache-control': 'public, max-age=20',
    'netlify-vary': 'query=day',
  });
};

export const config = { path: '/api/live' };
