import { clock, montanaDay } from './time';
import type { EventDay, LiveTeam, Plan } from './types';

export const PLAN_WORDS: Record<Plan, string> = {
  fixing: 'We’re fixing it and will rejoin', help: 'We need a hand or a part', done: 'We’re done, the car’s not going on',
};
const dayName = (date: string, days: EventDay[]) => days.find((d) => d.date === date)?.label ?? date;

/** "Last seen 1:52 PM", or the day if it was an earlier one. */
export function teamLine(t: Pick<LiveTeam, 'last' | 'brokenDown'>, days: EventDay[], today: string): string {
  if (t.brokenDown) return `Broke down on ${dayName(t.brokenDown, days)}`;
  if (!t.last) return 'Not on the map yet';
  const day = montanaDay(t.last.t);
  return `Last seen ${day === today ? '' : `${dayName(day, days)}, `}${clock(t.last.t)}`;
}
