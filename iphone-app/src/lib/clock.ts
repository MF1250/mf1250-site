import { useEffect, useState } from 'react';
import { DEMO_NOW } from './demo';
import { app } from './store';

let demoStart = 0;
export const startDemoClock = () => { demoStart = Date.now(); };
/** Seconds since 1970. In the example day it is always Friday afternoon of Day 3. */
export const now = () => (app().session?.demo ? DEMO_NOW + (Date.now() - demoStart) / 1000 : Date.now() / 1000);

/** The time, kept fresh on screen. */
export function useNow(every = 15000): number {
  const [t, setT] = useState(now);
  useEffect(() => { setT(now()); const i = setInterval(() => setT(now()), every); return () => clearInterval(i); }, [every]);
  return t;
}
