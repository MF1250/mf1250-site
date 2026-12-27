// The team's own route, ready to draw or share.
import { useEffect, useMemo, useState } from 'react';
import * as db from './db';
import { DEMO_NOW, DEMO_TODAY, DRIVE_START, DRIVE_STEPS, demoRoute, demoSpot } from './demo';
import { reachedAt, toLines, type LonLat, type Point } from './geo';
import { app, update, updateRecorder, useApp } from './store';
import { dayEnd, dayStart } from './time';

let step = DRIVE_START;
export const resetDrive = () => { step = DRIVE_START; };
/** The example car drives on while it is recording. Runs from the root screen. */
export function useDemoDrive(): void {
  const moving = useApp((s) => !!s.session?.demo && s.session.role === 'team' && s.recorder.on && !s.trouble);
  useEffect(() => {
    if (!moving) return;
    const i = setInterval(() => {
      if (step >= DRIVE_STEPS) return;
      step += 1;
      const { recorder, online } = app(), t = Math.max(DEMO_NOW, recorder.last?.[0] ?? 0) + 2, [lon, lat] = demoSpot(step);
      updateRecorder({ last: [t, lon, lat], ...(online ? { waiting: 0, sentAt: t } : { waiting: recorder.waiting + 1 }) });
    }, 2000);
    return () => clearInterval(i);
  }, [moving]);
}
export const setDemoSignal = (online: boolean) => {
  const { trouble, recorder } = app();
  update({ online, trouble: trouble && online ? { ...trouble, sent: true } : trouble });
  if (online) updateRecorder({ waiting: 0, sentAt: recorder.last?.[0] ?? null });
};

/** Lines for one day, or for every event day with 'all'. Redraws as new points come in. */
export function useMyRoute(day: string): LonLat[][] {
  const demo = useApp((s) => !!s.session?.demo), team = useApp((s) => s.session?.role === 'team');
  const last = useApp((s) => s.recorder.last?.[0] ?? 0), days = useApp((s) => s.content.days);
  const tick = demo ? last : Math.floor(last / 5);
  return useMemo(() => {
    if (!team) return [];
    const list = day === 'all' ? days.map((d) => d.date) : [day];
    return list.flatMap((d) => (demo ? demoRoute(d, step) : toLines(db.pointsBetween(dayStart(d), dayEnd(d)))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, team, day, days, tick]);
}

/** When the team first got to each place on a day, by code. */
export function useReached(day: string): Record<string, number> {
  const demo = useApp((s) => !!s.session?.demo), last = useApp((s) => s.recorder.last?.[0] ?? 0), places = useApp((s) => s.content.places);
  const [found, setFound] = useState<Record<string, number>>({});
  const tick = Math.floor(last / 30);
  useEffect(() => {
    const points: Point[] = demo
      ? demoRoute(day, step).flatMap((l) => l.map((p, i): Point => [DEMO_NOW - (day === DEMO_TODAY ? (step - i) * 50 : 86400), p[0], p[1]]))
      : db.pointsBetween(dayStart(day), dayEnd(day));
    const out: Record<string, number> = {};
    for (const w of places) { const t = reachedAt(points, w.ll); if (t) out[w.code] = t; }
    setFound(out);
  }, [demo, day, places, tick]);
  return found;
}
