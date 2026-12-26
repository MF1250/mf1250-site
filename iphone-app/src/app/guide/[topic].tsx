import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { now } from '../../lib/clock';
import { whereAmI, type Fix } from '../../lib/gps';
import { app, update, useApp } from '../../lib/store';
import { clock } from '../../lib/time';
import { Badge, Btn, Card, CheckRow, Field, Group, Icon, LinkBtn, Rich, Row, Steps, T, tap } from '../../ui/kit';
import { Page } from '../../ui/page';
import { C } from '../../ui/theme';

export const TOPICS = {
  emergency: 'Someone’s hurt or in danger', breakdown: 'If the car quits', places: 'Hideouts and waypoints', rules: 'Rules',
  schedule: 'Schedule', gear: 'Gear checklist', contacts: 'Who to call', privacy: 'Privacy and fine print',
} as const;

function Emergency() {
  const steps = useApp((s) => s.content.emergency), last = useApp((s) => s.recorder.last), demo = useApp((s) => !!s.session?.demo);
  const [fix, setFix] = useState<Fix | null>(null), [looking, setLooking] = useState(!demo);
  useEffect(() => {
    if (demo) return;
    const look = () => whereAmI().then((f) => { if (f) setFix(f); }, () => undefined).finally(() => setLooking(false));
    void look();
    const i = setInterval(() => void look(), 15000);
    return () => clearInterval(i);
  }, [demo]);
  const at = fix ?? (last && now() - last[0] < 86400 ? { t: last[0], lon: last[1], lat: last[2], accuracy: null } : null);
  return (
    <>
      <Card style={{ backgroundColor: C.red, borderColor: C.redEdge, gap: 4 }}>
        {at ? <>
          <T style={{ color: '#fff' }}>{fix || demo ? 'You are here. Read this out loud:' : `Your last known spot, from ${clock(at.t)}:`}</T>
          <T k="num" selectable style={{ color: '#fff', fontSize: 28, lineHeight: 35 }}>{at.lat.toFixed(5)},{'\n'}{at.lon.toFixed(5)}</T>
          {at.accuracy ? <T style={{ color: '#fff' }}>Good to about {Math.max(10, Math.round((at.accuracy * 3.28) / 10) * 10)} feet.</T> : null}
        </> : <T style={{ color: '#fff' }}>{looking ? 'Finding your exact location…' : 'Location is off for this app. Turn it on in iPhone Settings, or read the GPS from onX or your satellite device.'}</T>}
      </Card>
      <Btn tone="cream" onPress={() => void Linking.openURL('tel:911')}>Call 911</Btn>
      <Steps items={steps} />
      <T k="small">This app doesn’t call for help on its own, and nobody watches it for emergencies.</T>
    </>
  );
}
function Breakdown() {
  const steps = useApp((s) => s.content.breakdown), team = useApp((s) => s.session?.role === 'team' && !s.session.practice);
  return <><Steps items={steps} />{team ? <Btn tone="red" onPress={() => router.push('/trouble')}>Tell the organizers</Btn> : null}</>;
}
function Places() {
  const places = useApp((s) => s.content.places), days = useApp((s) => s.content.days);
  return (
    <>
      <T k="soft">Check road status and closures yourself before you go.</T>
      {days.map((d) => (
        <Group key={d.date} title={d.label}><View>{places.filter((p) => p.day === d.number).map((p) => (
          <Row key={p.code} start={<Badge place={p} />} title={p.kind === 'hideout' ? p.name : `${p.difficulty}, ${p.points} points`} sub={`${p.near}\n${p.ll[1].toFixed(5)}, ${p.ll[0].toFixed(5)}`}
            onPress={() => router.navigate({ pathname: '/map', params: { place: p.code, at: String(Date.now()) } })} />
        ))}</View></Group>
      ))}
    </>
  );
}
function Rules() {
  const rules = useApp((s) => s.content.rules), [q, setQ] = useState(''), [open, setOpen] = useState('');
  const found = useMemo(() => {
    const words = q.trim().toLowerCase();
    return rules.sections.map((x) => ({ ...x, intro: words && !x.intro.toLowerCase().includes(words) ? '' : x.intro, rules: x.rules.filter((r) => !words || `${r.title} ${r.text}`.toLowerCase().includes(words)) })).filter((x) => x.rules.length || x.intro);
  }, [q, rules]);
  return (
    <>
      <Field label="Search the rules" value={q} onChangeText={setQ} placeholder="Try: towing, tires, tie" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
      {q ? null : <Rich text={rules.intro} k="soft" />}
      {found.length ? null : <T k="soft">No rule mentions that. Try another word, or ask an organizer.</T>}
      {found.map((x) => (
        <Group key={x.title} title={x.title} gap={10}>
          {x.intro ? <Rich text={x.intro} k="soft" /> : null}
          <View>{x.rules.map((r) => {
            const id = `${x.title}/${r.title}`, on = open === id || !!q.trim();
            return (
              <View key={id}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => { tap(); setOpen(on ? '' : id); }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, gap: 12, borderTopWidth: 1, borderTopColor: C.line }}>
                  <T k="strong" style={{ flex: 1 }}>{r.title}</T><View style={{ transform: [{ rotate: on ? '90deg' : '0deg' }] }}><Icon name="next" size={20} color={C.faint} /></View>
                </Pressable>
                {on ? <View style={{ paddingBottom: 16 }}><Rich text={r.text} k="soft" /></View> : null}
              </View>
            );
          })}</View>
        </Group>
      ))}
    </>
  );
}
function Schedule() {
  const { days, note } = useApp((s) => s.content.schedule);
  return (
    <>
      <View>{days.map((d) => (
        <View key={d.date} style={{ flexDirection: 'row', gap: 16, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <T k="big" style={{ width: 62, fontSize: 40, lineHeight: 44 }}>{d.date}</T>
          <View style={{ flex: 1, gap: 4 }}><T k="small" style={{ color: C.tan }}>{d.weekday}, {d.label.replace(' · ', ', ')}</T><T k="strong">{d.title}</T><Rich text={d.text} k="soft" /></View>
        </View>
      ))}</View>
      <Rich text={note} k="soft" />
    </>
  );
}
function Gear() {
  const gear = useApp((s) => s.content.gear), done = useApp((s) => s.done), n = gear.filter((g) => done[`gear:${g}`]).length;
  return (
    <>
      <T k="soft">{n === gear.length ? 'All packed.' : `${n} of ${gear.length} packed. Tap each one as it goes in the car.`}</T>
      <View>{gear.map((g) => <CheckRow key={g} text={g} on={!!done[`gear:${g}`]} onPress={() => update({ done: { ...app().done, [`gear:${g}`]: !done[`gear:${g}`] } })} />)}</View>
    </>
  );
}
function Contacts() {
  const contacts = useApp((s) => s.content.contacts);
  return (
    <>
      <View>{contacts.map((c) => { const phone = /^[+()\d\s.-]{7,}$/.test(c.value) ? c.value.replace(/[^+\d]/g, '') : ''; return <Row key={c.label} title={c.label} sub={c.value || 'The organizers will add this before the event'} onPress={phone ? () => void Linking.openURL(`tel:${phone}`) : undefined} />; })}</View>
      <LinkBtn onPress={() => void Linking.openURL('https://mf1250.com/contact/')}>Send the organizers a note</LinkBtn>
    </>
  );
}
function Privacy() {
  const c = useApp((s) => s.content);
  return (
    <>
      {c.privacy.map((p) => <Group key={p.heading} title={p.heading} gap={8}><Rich text={p.text} k="soft" /></Group>)}
      <Group title="The fine print" gap={8}><Rich text={c.fine_print} k="soft" /></Group>
      <T k="small">Updated {c.privacy_updated}. Map data © OpenStreetMap contributors, through OpenFreeMap and OpenMapTiles. Terrain from AWS Terrain Tiles (USGS 3DEP, SRTM).</T>
    </>
  );
}
const BODY = { emergency: Emergency, breakdown: Breakdown, places: Places, rules: Rules, schedule: Schedule, gear: Gear, contacts: Contacts, privacy: Privacy };

export default function Topic() {
  const topic = useLocalSearchParams<{ topic: keyof typeof TOPICS }>().topic, Body = BODY[topic];
  return <Page><T k="h1">{TOPICS[topic] ?? 'Not found'}</T>{Body ? <Body /> : null}</Page>;
}
