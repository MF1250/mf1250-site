import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useNow } from '../lib/clock';
import { askToNotify } from '../lib/notify';
import { startRecording } from '../lib/recorder';
import { useMyRoute, useReached } from '../lib/route';
import { lastStage, ordinal, rank } from '../lib/scores';
import { app, update, updateRecorder, useApp } from '../lib/store';
import { queueMessage } from '../lib/sync';
import { clock, longDay, montanaDay, phaseOf, when } from '../lib/time';
import { Badge, Btn, buzz, Card, CheckRow, Group, Icon, LinkBtn, Rich, Row, T } from './kit';
import { Page } from './page';
import { RouteSketch } from './RouteSketch';
import { C } from './theme';

/** What's happening with the route's points, in one plain line. */
export function useSendStatus(): string {
  const { waiting, sentAt, problem } = useApp((s) => s.recorder), session = useApp((s) => s.session), now = useNow();
  if (session?.practice) return 'Saved on this phone only.';
  if (problem === 'code') return 'Saved here, but your team code stopped working. Ask the organizers for a new one.';
  if (waiting > 3) return 'Saved on this phone. It sends when there’s signal.';
  return sentAt ? `Sent to the live map ${now - sentAt < 90 ? 'just now' : `at ${when(sentAt, now)}`}.` : 'Saved on this phone.';
}

function RecordCard({ day }: { day: string }) {
  const rec = useApp((s) => s.recorder), demo = useApp((s) => !!s.session?.demo), lines = useMyRoute(day), now = useNow(), status = useSendStatus();
  const [busy, setBusy] = useState(false), [wide, setWide] = useState(300);
  async function start() {
    if (demo) { updateRecorder({ on: true, since: now }); return; }
    setBusy(true);
    try { if (await startRecording()) { buzz('Success'); void askToNotify(); } } finally { setBusy(false); }
  }
  const drawn = lines.some((l) => l.length > 1);
  return (
    <View style={{ backgroundColor: rec.on ? C.blue : 'rgba(27,25,22,0.95)', borderRadius: 20, borderWidth: 1, borderColor: rec.on ? C.blueEdge : C.edge, padding: 18, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: rec.on ? C.live : '#8d8371' }} />
        <T k="h2" style={{ flex: 1, color: '#fff' }}>{rec.on ? 'Recording your route' : 'Your route isn’t recording'}</T>
      </View>
      {drawn ? <View onLayout={(e) => setWide(e.nativeEvent.layout.width)}><RouteSketch lines={lines} width={wide} height={132} live={rec.on} color={rec.on ? '#dbe7fb' : C.soft} /></View> : null}
      {rec.on
        ? <T style={{ color: '#e4edfb' }}>{rec.since ? `Started ${when(rec.since, now)}. ` : ''}{rec.last ? `Last spot at ${clock(rec.last[0])}. ` : 'Finding GPS. '}{status}</T>
        : <T k="soft">{drawn ? 'What you’ve driven today is saved. Start again before you roll.' : 'Start it before you roll. It keeps going with the screen off, and with no signal.'}</T>}
      {rec.gap ? <T style={{ color: '#ffe2b8' }}>Part of your drive is missing, from {when(rec.gap.from, now)} to {when(rec.gap.to, now)}. Don’t swipe the app closed while you drive.</T> : null}
      {rec.permission === 'none' ? <View><T style={{ color: '#ffa79d' }}>Location is off for this app, so it can’t record.</T><LinkBtn onPress={() => void Linking.openSettings()}>Open iPhone Settings</LinkBtn></View> : null}
      {rec.on && rec.permission === 'while' ? <View><T style={{ color: '#ffe2b8' }}>Set Location to Always, or iOS may stop recording when the app is in the background.</T><LinkBtn color="#fff" onPress={() => void Linking.openSettings()}>Open iPhone Settings</LinkBtn></View> : null}
      {rec.on
        ? <View style={{ flexDirection: 'row', gap: 10 }}><Btn tone="cream" style={{ flex: 1 }} onPress={() => router.push('/map')}>See the map</Btn><Btn tone="ghost" onPress={() => router.push('/recording')}>Stop</Btn></View>
        : <Btn tone="cream" busy={busy} onPress={() => void start()}>Start recording</Btn>}
    </View>
  );
}

const TOLD = { fixing: 'You told them you’re fixing it and will rejoin.', help: 'You told them you need a hand or a part.', done: 'You told them the car’s not going on.' };
function TroubleCard() {
  const trouble = useApp((s) => s.trouble), now = useNow();
  if (!trouble) return null;
  return (
    <Card style={{ backgroundColor: C.redDeep, borderColor: '#9c342c' }}>
      <T k="h2">{trouble.sent ? 'The organizers know you’ve got car trouble.' : 'Car trouble, not sent yet.'}</T>
      <T>{TOLD[trouble.report.plan]} {trouble.sent ? `They have your spot from ${when(trouble.report.t, now)}.` : 'It sends by itself when there’s signal. If you need help now, use the radio or your satellite SOS.'}</T>
      <Btn tone="cream" onPress={() => { queueMessage({ action: 'rolling', t: Math.max(Math.floor(Date.now() / 1000), trouble.report.t + 1) }); update({ trouble: null }); buzz('Success'); }}>We’re rolling again</Btn>
    </Card>
  );
}

export function TeamToday() {
  const now = useNow(), content = useApp((s) => s.content), feed = useApp((s) => s.feed), team = useApp((s) => s.session?.team), done = useApp((s) => s.done), trouble = useApp((s) => s.trouble?.report.t), practice = useApp((s) => !!s.session?.practice), recording = useApp((s) => s.recorder.on);
  const today = montanaDay(now), phase = phaseOf(now, content.days), event = phase.kind === 'during' ? phase.day : null;
  const spots = content.places.filter((p) => event && p.day === event.number), home = spots.find((p) => p.kind === 'hideout'), reached = useReached(today);
  const mine = feed && lastStage(feed) ? rank(feed).find((r) => r.slug === team?.slug) : null;
  const check = (key: string) => update({ done: { ...app().done, [key]: !app().done[key] } });
  return (
    <Page hills top={trouble}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T k="big">{event ? event.label : phase.kind === 'before' ? `${phase.days} ${phase.days === 1 ? 'day' : 'days'}` : 'That’s a wrap'}</T>
          <T k="soft">{event ? `${longDay(event.date)}.${home ? ` Tonight, ${home.name}.` : ' Back to the finish.'}` : phase.kind === 'before' ? `until the start on ${longDay(phase.first.date)}` : `Thanks for driving, ${team?.team}.`}</T>
        </View>
        {mine ? <View style={{ alignItems: 'flex-end' }}><T k="num">{ordinal(mine.rank)}</T><T k="small">after Day {lastStage(feed!)}</T></View> : null}
      </View>
      {content.notice ? <Card><Rich text={content.notice} /></Card> : null}
      <TroubleCard />
      {phase.kind !== 'after' || recording || practice ? <RecordCard day={today} /> : <Btn onPress={() => router.push('/map')}>See your route on the map</Btn>}
      {practice ? <Card><T k="strong">This is a practice drive.</T><T k="soft">Your route stays on this phone. When you get your team code, sign out in Settings and join your team.</T></Card> : null}
      {event ? (
        <Group title="Today’s stops">
          <View>{spots.map((p) => {
            const at = reached[p.code];
            return <Row key={p.code} start={<Badge place={p} />} title={p.kind === 'hideout' ? p.name : `${p.difficulty}, ${p.points} points`} sub={p.near}
              end={at ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name="check" size={16} color={C.good} width={2.6} /><T k="small" style={{ color: C.good }}>{clock(at)}</T></View> : undefined}
              label={`${p.name}${at ? `, reached at ${clock(at)}` : ''}. Show on the map`} onPress={() => router.push({ pathname: '/map', params: { place: p.code, at: String(Date.now()) } })} />;
          })}</View>
        </Group>
      ) : null}
      {event ? (
        <Group title="Today’s list">
          <View>{content.routine.map((t, i) => <CheckRow key={i} text={t.replace(/\.$/, '')} on={!!done[`${today}:${i}`]} onPress={() => check(`${today}:${i}`)} />)}</View>
        </Group>
      ) : phase.kind === 'before' ? (
        <Group title="Get ready">
          <View>
            <Row title="Pack the car" sub={`${content.gear.filter((g) => done[`gear:${g}`]).length} of ${content.gear.length} required items packed`} onPress={() => router.push('/guide/gear')} />
            <Row title="Read the rules" sub="Every rule, with search" onPress={() => router.push('/guide/rules')} />
            <Row title="See the stops" sub="Every Hideout and waypoint, with GPS" onPress={() => router.push('/guide/places')} />
          </View>
        </Group>
      ) : null}
      {practice || phase.kind === 'after' ? null : <Btn tone="red" onPress={() => router.push('/trouble')}>We’ve got car trouble</Btn>}
    </Page>
  );
}
