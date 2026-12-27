import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { now, useNow } from '../lib/clock';
import * as db from '../lib/db';
import { DEMO_NOW, demoRoute, DRIVE_STEPS } from '../lib/demo';
import type { Point } from '../lib/geo';
import { toGpx } from '../lib/gpx';
import { eraseRoute, startRecording, stopRecording } from '../lib/recorder';
import { app, updateRecorder, useApp } from '../lib/store';
import { shareGpx } from '../lib/share-file';
import { dayEnd, dayStart, montanaDay, shortDay } from '../lib/time';
import { ask } from '../ui/ask';
import { Btn, Group, LinkBtn, Row, T } from '../ui/kit';
import { attempt } from '../ui/OrganizerToday';
import { Page, useCloseButton } from '../ui/page';
import { useSendStatus } from '../ui/TeamToday';

export default function Recording() {
  useCloseButton();
  const rec = useApp((s) => s.recorder), session = useApp((s) => s.session), days = useApp((s) => s.content.days), status = useSendStatus(), t = useNow();
  const [busy, setBusy] = useState(false), today = montanaDay(t), demo = !!session?.demo;
  const list = [...new Set([...days.map((d) => d.date), today])].sort().flatMap((date) => {
    const p: Point[] = demo ? demoRoute(date, DRIVE_STEPS).flat().map((x, i): Point => [DEMO_NOW + i * 30, x[0], x[1]]) : db.pointsBetween(dayStart(date), dayEnd(date));
    return p.length > 1 ? [{ date, name: days.find((d) => d.date === date)?.label ?? shortDay(date), points: p }] : [];
  });
  async function toggle() {
    if (demo) { updateRecorder(rec.on ? { on: false, since: null } : { on: true, since: now() }); router.back(); return; }
    setBusy(true);
    if (rec.on) { await stopRecording(); router.back(); } else await startRecording();
    setBusy(false);
  }
  async function erase() {
    const waiting = app().recorder.waiting;
    if (await ask('Erase your route from this phone?', `${waiting ? 'Some of it hasn’t been sent to the live map yet, and it will be lost. ' : ''}This can’t be undone.`, 'Erase', true)) eraseRoute();
  }
  return (
    <Page>
      <View style={{ gap: 10 }}>
        <T k="h1">{rec.on ? 'Recording is on.' : 'Recording is off.'}</T>
        <T k="soft">{status}</T>
        {session?.practice ? null : <T k="soft">Followers see your car {app().content.delay} minutes behind. Organizers see it right away. Speed is never saved.</T>}
      </View>
      <Btn tone={rec.on ? 'red' : 'blue'} busy={busy} onPress={() => void toggle()}>{rec.on ? 'Stop recording for the night' : 'Start recording'}</Btn>
      {list.length ? (
        <Group title="Saved on this phone">
          <T k="soft">Tap a day to share it as a map file (GPX). It’s a handy backup if your onX track goes missing.</T>
          <View>{list.map((d) => <Row key={d.date} title={d.name} sub={shortDay(d.date)} label={`Share ${d.name}`} onPress={() => void attempt(() => shareGpx(`misfire-1250-${d.date}.gpx`, toGpx(`${session?.team?.team ?? 'Misfire 1250'}, ${d.name}`, d.points)))} />)}</View>
          {demo || rec.on ? null : <LinkBtn color="#ffa79d" onPress={() => void erase()}>Erase my route from this phone</LinkBtn>}
        </Group>
      ) : null}
    </Page>
  );
}
