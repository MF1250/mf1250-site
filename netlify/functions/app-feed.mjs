// Alerts and standings for the iPhone app. Anyone can read the public part; a team's code adds the
// alerts meant only for teams.
import { feed } from '../lib/app.mjs';
import { json, openStore, teamForAppCode } from '../lib/live.mjs';

export default async (req, context) => {
  const store = openStore(context);
  const now = Math.floor(Date.now() / 1000);
  if (new URL(req.url).searchParams.has('team')) {
    if (!teamForAppCode((req.headers.get('authorization') ?? '').replace(/^Bearer /, ''))) return json({ error: 'Unknown team code.' }, 403);
    return json({ now, ...await feed(store, { forTeams: true }) });
  }
  return json({ now, ...await feed(store) }, 200, {
    'cache-control': 'public, max-age=0, must-revalidate',
    'netlify-cdn-cache-control': 'public, max-age=20',
    'netlify-vary': 'query=team',
  });
};

export const config = { path: '/api/app/feed', method: 'GET' };
