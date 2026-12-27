import * as Clipboard from 'expo-clipboard';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { open } from '../../lib/open';
import { useNow } from '../../lib/clock';
import type { LonLat } from '../../lib/geo';
import { whereAmI } from '../../lib/gps';
import { useMyRoute, useReached } from '../../lib/route';
import { useApp } from '../../lib/store';
import { refreshLive } from '../../lib/sync';
import { clock, montanaDay, phaseOf } from '../../lib/time';
import { teamLine } from '../../lib/words';
import { Badge, Icon, RoundBtn, T, Tabs, tap, TeamDot, type IconName } from '../../ui/kit';
import { MapPage, type MapHandle, type MapMessage } from '../../ui/MapPage';
import { C, F, teamColor } from '../../ui/theme';

type Pick = { team?: number; place?: string };
const LATE = 15 * 60;

function MapBtn({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(18,17,15,0.95)', borderWidth: 1, borderColor: '#5a5346', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={21} />
    </Pressable>
  );
}

export default function MapScreen() {
  const go = useLocalSearchParams<{ place?: string; team?: string; ll?: string; at?: string }>();
  const now = useNow(30000), focused = useIsFocused();
  const content = useApp((s) => s.content), session = useApp((s) => s.session), online = useApp((s) => s.online), rec = useApp((s) => s.recorder), liveAll = useApp((s) => s.live);
  const today = montanaDay(now), phase = phaseOf(now, content.days), mine = session?.role === 'team';
  const [day, setDay] = useState<string>(phase.kind === 'during' ? phase.day.date : 'all');
  const [pick, setPick] = useState<Pick>({}), [ready, setReady] = useState(false), [bottom, setBottom] = useState(74), [copied, setCopied] = useState(false), [spot, setSpot] = useState<LonLat | null>(null);
  const map = useRef<MapHandle>(null), handled = useRef(''), fitted = useRef('');
  const live = liveAll[day], number = content.days.find((d) => d.date === day)?.number ?? 0;
  // A practice drive or a test before the event is on neither an event day nor "all", so show today's.
  const offDay = mine && !content.days.some((d) => d.date === today);
  const eventRoute = useMyRoute(day), todayRoute = useMyRoute(today), route = offDay && day === 'all' ? [...eventRoute, ...todayRoute] : eventRoute;
  const reached = useReached(day === 'all' ? today : day);

  useEffect(() => { if (focused) void refreshLive(day); }, [day, focused, now]);

  const here = spot ?? (mine && rec.on && rec.last ? [rec.last[1], rec.last[2]] as LonLat : null);
  const teams = useMemo(() => (live?.teams ?? []).map((t) => {
    const own = mine && t.slug === session?.team?.slug;
    return {
      no: t.no, name: t.team, color: teamColor(t.no), trail: t.trail, mine: own, down: !!t.brokenDown,
      at: own && rec.on ? null : t.last?.ll ?? null, late: !t.brokenDown && !!t.last && !!live && live.asOf - t.last.t > LATE,
    };
  }), [live, mine, rec.on, session?.team?.slug]);

  useEffect(() => {
    if (ready) map.current?.send({ type: 'set', state: { teams, places: content.places, mine: route, day: number, picked: pick, here, bottom } });
  }, [ready, teams, content.places, route, number, pick, here, bottom]);

  const fit = useCallback((animate = true) => {
    const drawn = [...teams.flatMap((t) => t.trail.flat()), ...route.flat()];
    const stops = content.places.filter((p) => !number || p.day === number || (p.kind === 'hideout' && p.day === number - 1) || (p.kind === 'hq' && (number === 1 || number === 4))).map((p) => p.ll);
    map.current?.send({ type: 'fit', points: offDay && route.length && !drawn.length ? route.flat() : [...drawn, ...stops], animate });
  }, [teams, route, content.places, number, offDay]);
  useEffect(() => {
    if (!ready || fitted.current === day || (go.at && go.at !== handled.current)) return;
    fit(!!fitted.current); fitted.current = day;
  }, [ready, day, fit, go.at]);

  /* opened from another screen, for one place or team */
  useEffect(() => {
    if (!ready || !go.at || go.at === handled.current) return;
    handled.current = go.at;
    if (go.place) {
      const p = content.places.find((x) => x.code === go.place);
      if (!p) return;
      const d = content.days.find((x) => x.number === p.day)?.date;
      if (d) { fitted.current = d; setDay(d); }
      setPick({ place: p.code }); map.current?.send({ type: 'go', ll: p.ll, zoom: 9.5 });
    } else if (go.team) {
      const t = (liveAll.all ?? live)?.teams.find((x) => x.no === Number(go.team)), ll = go.ll ? go.ll.split(',').map(Number) as LonLat : t?.last?.ll;
      fitted.current = 'all'; setDay('all'); setPick({ team: Number(go.team) });
      if (ll) map.current?.send({ type: 'go', ll, zoom: 9.5 });
    }
  }, [ready, go.at, go.place, go.team, go.ll, content, live, liveAll.all]);

  function hear(m: MapMessage) {
    if (m.type === 'ready') { fitted.current = ''; setReady(true); }
    else if (m.type === 'team') { tap(); setPick({ team: m.no }); }
    else if (m.type === 'place') { tap(); setPick({ place: m.code }); setCopied(false); }
    else if (m.type === 'ground') setPick({});
  }
  const pickTeam = (no: number) => {
    const t = live?.teams.find((x) => x.no === no);
    setPick({ team: no });
    if (t?.last) map.current?.send({ type: 'go', ll: t.last.ll, zoom: 8.5 });
  };
  async function findMe() {
    const f = session?.demo ? null : await whereAmI().catch(() => null), ll: LonLat | null = f ? [f.lon, f.lat] : here;
    if (!ll) return;
    if (!rec.on) setSpot(ll);
    map.current?.send({ type: 'go', ll, zoom: 12 });
  }

  const team = live?.teams.find((t) => t.no === pick.team) ?? liveAll.all?.teams.find((t) => t.no === pick.team);
  const place = content.places.find((p) => p.code === pick.place);
  const gps = place ? `${place.ll[1].toFixed(5)}, ${place.ll[0].toFixed(5)}` : '';
  const note = !live ? (online ? '' : 'No signal. Other teams show up once you have it.')
    : !online ? `No signal. Other teams as of ${clock(live.asOf)}` : session?.role !== 'org' && live.started ? `Other teams run ${live.delay || content.delay} minutes behind` : '';
  const glass = 'rgba(18,17,15,0.95)';
  return (
    <View style={{ flex: 1, backgroundColor: '#14120f' }}>
      <MapPage ref={map} onMessage={hear} />
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 12, left: 12, right: 12, gap: 8 }}>
        <Tabs dark items={[...content.days.map((d) => ({ v: d.date, t: d.label })), { v: 'all', t: 'All' }]} value={day} onChange={(d) => { setDay(d); setPick({}); }} />
        {note ? <View style={{ alignSelf: 'flex-start', backgroundColor: glass, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 }}><T k="small" style={{ color: C.cream }}>{note}</T></View> : null}
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 12, bottom: bottom + 14, gap: 8 }}>
        <MapBtn icon="plus" label="Zoom in" onPress={() => map.current?.send({ type: 'zoom', by: 1 })} />
        <MapBtn icon="minus" label="Zoom out" onPress={() => map.current?.send({ type: 'zoom', by: -1 })} />
        <MapBtn icon="fit" label="Show the whole route" onPress={() => fit()} />
        <MapBtn icon="me" label="Show where I am" onPress={() => void findMe()} />
      </View>
      <View onLayout={(e) => setBottom(Math.round(e.nativeEvent.layout.height))} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: glass, borderTopLeftRadius: team || place ? 20 : 0, borderTopRightRadius: team || place ? 20 : 0 }}>
        {place ? (
          <View style={{ padding: 16, gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Badge place={place} size={42} />
              <View style={{ flex: 1 }}><T k="strong">{place.kind === 'bonus' ? `${place.name}, ${place.points} points` : place.name}</T><T k="small">{[place.near, place.ele_ft && `${Math.round(place.ele_ft).toLocaleString('en-US')} ft`].filter(Boolean).join('. ')}</T></View>
              <RoundBtn icon="close" label="Close" onPress={() => setPick({})} />
            </View>
            {mine && reached[place.code] ? <T style={{ color: C.good }}>Your route reached it at {clock(reached[place.code]!)}.</T> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <T selectable style={{ fontVariant: ['tabular-nums'] }}>{gps}</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip onPress={() => { void Clipboard.setStringAsync(gps); setCopied(true); }}>{copied ? 'Copied' : 'Copy GPS'}</Chip>
                <Chip onPress={() => open(Platform.OS === 'ios' ? `maps://?ll=${place.ll[1]},${place.ll[0]}&q=${encodeURIComponent(place.name)}` : `https://www.google.com/maps/search/?api=1&query=${place.ll[1]},${place.ll[0]}`)}>Open in Maps</Chip>
              </View>
            </View>
          </View>
        ) : team ? (
          <View style={{ padding: 16, gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <TeamDot no={team.no} size={42} down={!!team.brokenDown} />
              <View style={{ flex: 1 }}><T k="strong">{team.team}</T><T k="small">{team.vehicle}</T></View>
              <RoundBtn icon="close" label="Close" onPress={() => setPick({})} />
            </View>
            <T>{mine && team.slug === session?.team?.slug && rec.on ? 'This is you.' : `${teamLine(team, content.days, today)}.`}{team.battery != null && session?.role === 'org' ? ` Phone at ${team.battery}%.` : ''}</T>
          </View>
        ) : live?.teams.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: 12 }}>
            {live.teams.map((t) => (
              <Pressable key={t.no} accessibilityRole="button" onPress={() => { tap(); pickTeam(t.no); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 48, paddingLeft: 8, paddingRight: 15, borderRadius: 24, borderWidth: 1, borderColor: '#4a443b', backgroundColor: C.panel }}>
                <TeamDot no={t.no} size={31} down={!!t.brokenDown} /><Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.semi, fontSize: 15, color: C.cream }}>{t.team}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : <View style={{ height: 1 }} />}
      </View>
    </View>
  );
}
const Chip = ({ children, onPress }: { children: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: '#6b6254', paddingHorizontal: 15, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
    <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.semi, fontSize: 15, color: C.cream }}>{children}</Text>
  </Pressable>
);
