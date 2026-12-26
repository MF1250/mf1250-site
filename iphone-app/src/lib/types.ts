import type { LonLat } from './geo.ts';

export type EventDay = { date: string; label: string; number: number };
export type Place = {
  kind: 'bonus' | 'hideout' | 'hq'; code: string; name: string; ll: LonLat; near?: string;
  day?: number; difficulty?: 'Easy' | 'Medium' | 'Hard'; points?: number; ele_ft?: number;
};
export type Section = { heading: string; text: string };
export type Content = {
  dates: string; days: EventDay[]; delay: number; places: Place[]; notice: string;
  schedule: { days: { date: string; weekday: string; label: string; title: string; text: string }[]; note: string };
  rules: { intro: string; sections: { title: string; intro: string; rules: { title: string; text: string }[] }[] };
  prize: { intro: string; facts: { lead: string; text: string }[] };
  gear: string[]; emergency: string[]; breakdown: string[]; routine: string[];
  contacts: { label: string; value: string }[];
  privacy_updated: string; privacy: Section[]; fine_print: string;
};

export type Team = { no: number; slug: string; team: string; vehicle: string };
export type LiveTeam = Team & {
  last: { t: number; ll: LonLat; day?: string } | null;
  trail: LonLat[][]; brokenDown: string | null; battery?: number | null; received?: number | null;
};
export type Live = { day: string; asOf: number; now: number; delay: number; started: boolean; teams: LiveTeam[] };
export type Alert = { id: string; t: number; text: string; to: 'everyone' | 'teams' };
export type Standings = { updated: number | null; final: boolean; stages: Record<string, Record<string, number>> };
export type Feed = { alerts: Alert[]; standings: Standings; teams: Team[] };
export type Plan = 'fixing' | 'help' | 'done';
export type Trouble = { t: number; plan: Plan; note: string; ll: LonLat | null };
export type OrganizerFeed = Feed & { trouble: Record<string, Trouble>; codes: Record<string, string> };

export type Role = 'team' | 'fan' | 'org';
/** demo: the made-up example day. practice: a real recording that stays on this phone. */
export type Session = { role: Role; demo: boolean; practice: boolean; team: Team | null };
