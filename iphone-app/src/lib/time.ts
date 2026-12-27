// Everything in the app runs on Montana time, whatever the phone is set to.
import type { EventDay } from './types.ts';

const ZONE = 'America/Denver';
const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const hm = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hour: 'numeric', minute: '2-digit' });
const long = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
const short = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });

export const montanaDay = (seconds: number) => ymd.format(new Date(seconds * 1000));
export const clock = (seconds: number) => hm.format(new Date(seconds * 1000)).replace(/\s/g, ' ');
const noon = (day: string) => new Date(`${day}T12:00:00Z`);
export const longDay = (day: string) => long.format(noon(day));
export const shortDay = (day: string) => short.format(noon(day));
export const daysBetween = (from: string, to: string) => Math.round((+noon(to) - +noon(from)) / 86400000);

/** "2:14 PM" for today, "Yesterday, 9:30 PM", or "Thu, May 13, 9:30 PM". */
export function when(seconds: number, now: number): string {
  const day = montanaDay(seconds), ago = daysBetween(day, montanaDay(now));
  return ago === 0 ? clock(seconds) : `${ago === 1 ? 'Yesterday' : shortDay(day)}, ${clock(seconds)}`;
}

export type Phase =
  | { kind: 'before'; days: number; first: EventDay }
  | { kind: 'during'; day: EventDay }
  | { kind: 'after' };

/** Where we are in the event. A day between event days counts as the one before it. */
export function phaseOf(now: number, days: EventDay[]): Phase {
  const today = montanaDay(now), first = days[0]!, last = days.at(-1)!;
  if (today < first.date) return { kind: 'before', days: daysBetween(today, first.date), first };
  if (today > last.date) return { kind: 'after' };
  return { kind: 'during', day: days.findLast((d) => d.date <= today)! };
}

/** The first second of a Montana day. */
export function dayStart(day: string): number {
  const utc = Date.parse(`${day}T00:00:00Z`) / 1000;
  return [6, 7].map((h) => utc + h * 3600).find((t) => montanaDay(t) === day && montanaDay(t - 1) !== day) ?? utc + 7 * 3600;
}
export const dayEnd = (day: string) => dayStart(montanaDay(dayStart(day) + 30 * 3600));
