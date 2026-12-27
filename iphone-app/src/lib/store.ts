// One small shared state for the whole app. Screens read it with useApp(); lib/ code changes it.
import { useSyncExternalStore } from 'react';
import bundled from '../generated/content.json';
import * as db from './db';
import type { Point } from './geo';
import type { Content, Feed, Live, OrganizerFeed, Session, Trouble } from './types';

export type Permission = 'unknown' | 'none' | 'while' | 'always';
export type Recorder = {
  on: boolean; since: number | null; last: Point | null; permission: Permission;
  waiting: number; sentAt: number | null; problem: 'code' | null; gap: { from: number; to: number } | null;
};
export type State = {
  session: Session | null; content: Content; online: boolean;
  feed: Feed | null; feedAt: number | null; live: Record<string, Live>; org: OrganizerFeed | null;
  recorder: Recorder; trouble: { report: Trouble; sent: boolean } | null;
  seenAlert: number; done: Record<string, boolean>;
};

const newest = db.get<Content | null>('content', null);
let state: State = {
  session: db.get<Session | null>('session', null),
  content: { ...(bundled as unknown as Content), ...newest },
  online: true,
  feed: db.get<Feed | null>('feed', null), feedAt: db.get<number | null>('feedAt', null),
  live: db.get<Record<string, Live>>('live', {}), org: null,
  recorder: { on: false, since: db.get<number | null>('since', null), last: db.lastPoint(), permission: 'unknown', waiting: db.waitingCount(), sentAt: db.get<number | null>('sentAt', null), problem: null, gap: null },
  trouble: db.get<State['trouble']>('trouble', null),
  seenAlert: db.get<number>('seenAlert', 0), done: db.get<Record<string, boolean>>('done', {}),
};

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const app = () => state;

/** Remembered between launches, unless this is the example day. */
const KEPT = ['session', 'feed', 'feedAt', 'live', 'trouble', 'seenAlert', 'done'] as const;
export function update(change: Partial<State>): void {
  state = { ...state, ...change };
  if (!state.session?.demo) for (const k of KEPT) if (k in change) db.set(k, state[k]);
  listeners.forEach((f) => f());
}
export const updateRecorder = (change: Partial<Recorder>) => update({ recorder: { ...state.recorder, ...change } });

export function useApp<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => pick(state), () => pick(state));
}
