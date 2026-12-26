import type { Feed } from './types';

export type Scored = { slug: string; no: number; team: string; vehicle: string; total: number; rank: number; stages: Record<string, number> };

/** Teams in order. Tied teams share a place, as the rules say. `stage` 0 adds every stage together. */
export function rank(feed: Feed, stage = 0): Scored[] {
  const { stages } = feed.standings;
  const keys = stage ? [String(stage)] : Object.keys(stages);
  const rows = feed.teams.map((t) => ({
    ...t, rank: 0, total: Math.round(keys.reduce((n, k) => n + (stages[k]?.[t.slug] ?? 0), 0) * 10) / 10,
    stages: Object.fromEntries(Object.entries(stages).filter(([, s]) => s[t.slug] !== undefined).map(([k, s]) => [k, s[t.slug]!])),
  })).sort((a, b) => b.total - a.total || a.no - b.no);
  rows.forEach((r, i) => { r.rank = i && rows[i - 1]!.total === r.total ? rows[i - 1]!.rank : i + 1; });
  return rows;
}
export const lastStage = (feed: Feed) => Math.max(0, ...Object.keys(feed.standings.stages).map(Number));
export const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
export const points = (n: number) => n.toLocaleString('en-US');
