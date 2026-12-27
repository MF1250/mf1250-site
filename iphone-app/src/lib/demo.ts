// The example day: Friday of Day 3 with ten made-up teams on real roads. It shows people (and App
// Store reviewers) how everything works before the event, without signing in or sending anything.
import raw from '../generated/demo.json';
import type { LonLat } from './geo';
import type { Alert, Feed, Live, LiveTeam, OrganizerFeed, Team } from './types';

type DemoTeam = Team & { last: LiveTeam['last']; brokenDown: string | null; trails: Record<string, LonLat[][]> };
const data = raw as unknown as { now: number; today: string; teams: DemoTeam[]; stages: Feed['standings']['stages'] };

export const DEMO_NOW = data.now;
export const DEMO_TODAY = data.today;
export const DEMO_TEAM: Team = pickTeam(data.teams[0]!);
function pickTeam({ no, slug, team, vehicle }: Team): Team { return { no, slug, team, vehicle }; }

/** Example Team 1 is still driving: its last stretch plays out while the example is recording. */
const drive = data.teams[0]!.trails[DEMO_TODAY]![0]!;
export const DRIVE_STEPS = drive.length;
export const DRIVE_START = Math.round(drive.length * 0.8);
export const demoRoute = (day: string, step: number): LonLat[][] =>
  (day === DEMO_TODAY ? [drive.slice(0, step)] : data.teams[0]!.trails[day] ?? []);
export const demoSpot = (step: number): LonLat => drive[Math.min(step, drive.length) - 1]!;

export function demoLive(day: string, delay: number): Live {
  return {
    day, asOf: DEMO_NOW - delay * 60, now: DEMO_NOW, delay, started: true,
    teams: data.teams.map((t) => ({
      ...pickTeam(t), last: t.last, brokenDown: t.brokenDown, battery: 60 + t.no * 3,
      trail: day === 'all' ? Object.values(t.trails).flat() : t.trails[day] ?? [],
    })),
  };
}
const ago = (hours: number) => DEMO_NOW - hours * 3600;
const alerts: Alert[] = [
  { id: 'a', t: ago(5.9), to: 'everyone', text: 'Rain is due west of Kalispell this afternoon. Dirt will be slick, so give yourself extra time to reach Hideout 3.' },
  { id: 'b', t: ago(8.3), to: 'teams', text: 'Driver briefing in 20 minutes. One person from every team, please.' },
  { id: 'c', t: ago(17.5), to: 'everyone', text: 'Day 2 scores are up.' },
];
export const demoFeed = (forTeams: boolean): Feed => ({
  alerts: alerts.filter((a) => forTeams || a.to === 'everyone'), teams: data.teams.map(pickTeam),
  standings: { updated: ago(17.5), final: false, stages: data.stages },
});
export const demoOrganizer = (): OrganizerFeed => ({
  ...demoFeed(true),
  trouble: { 'example-team-8': { t: ago(0.7), plan: 'help', note: 'Lost the front driveshaft. We need two people and a floor jack.', ll: data.teams[7]!.last!.ll } },
  codes: Object.fromEntries(data.teams.map((t) => [t.slug, `EXAM${'23456789AB'[t.no - 1]}PLE`])),
});
