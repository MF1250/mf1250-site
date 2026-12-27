// Talks to the website's server. Every call can fail: most of the route has no signal.
import Constants from 'expo-constants';
import type { Content, Feed, Live, OrganizerFeed, Team } from './types';

const SERVER: string = process.env.EXPO_PUBLIC_SERVER ?? Constants.expoConfig?.extra?.server ?? 'https://mf1250.com';

/** status 0 means no answer at all, which is what no signal looks like. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function call<T>(path: string, { key, body }: { key?: string; body?: object } = {}): Promise<T> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
  let r: Response;
  try {
    r = await fetch(SERVER + path, {
      method: body ? 'POST' : 'GET', signal: stop.signal,
      headers: { ...(key && { authorization: `Bearer ${key}` }), ...(body && { 'content-type': 'application/json' }) },
      ...(body && { body: JSON.stringify(body) }),
    });
    const answer = await r.json().catch(() => null) as (T & { error?: string }) | null;
    if (!r.ok || !answer) throw new ApiError(answer?.error ?? 'The Misfire server isn’t answering. Try again in a minute.', r.status || 500);
    return answer;
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError('No signal right now.', 0);
  } finally { clearTimeout(timer); }
}

export const join = (code: string) => call<{ team: Team }>('/api/app/team', { key: code, body: { action: 'join' } }).then((r) => r.team);
export const sendPoints = (code: string, points: number[][], battery: number | null) =>
  call<{ ok: true }>('/api/app/team', { key: code, body: { action: 'track', points, battery } });
export const tell = (code: string, body: object) => call<{ ok: true }>('/api/app/team', { key: code, body });
export const feed = (code?: string) => call<Feed>(code ? '/api/app/feed?team=1' : '/api/app/feed', { key: code });
export const live = (day: string) => call<Live>(`/api/live?day=${day}`);
export const content = () => call<Content>('/app/content.json');

export const organizerFeed = (password: string) => call<OrganizerFeed>('/api/app/organizer', { key: password });
export const organizerDo = (password: string, body: object) => call<{ ok: true }>('/api/app/organizer', { key: password, body });
export const organizerLive = (password: string, day: string) => call<Live>(`/api/organizer?day=${day}`, { key: password });
export const markDown = (password: string, day: string, team: number, brokenDown: boolean) =>
  call<{ ok: true }>(`/api/organizer?day=${day}`, { key: password, body: { team, brokenDown } });
