import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useNow } from '../lib/clock';
import { useApp } from '../lib/store';
import { refreshLive } from '../lib/sync';
import { longDay, montanaDay, phaseOf } from '../lib/time';
import { teamLine } from '../lib/words';
import { Btn, Card, Group, Rich, Row, T, TeamDot } from './kit';
import { Page } from './page';

export function FanToday() {
  const now = useNow(30000), content = useApp((s) => s.content), feed = useApp((s) => s.feed), all = useApp((s) => s.live.all);
  const phase = phaseOf(now, content.days), today = montanaDay(now);
  useEffect(() => { void refreshLive('all'); }, [now]);
  const teams = all?.teams ?? feed?.teams.map((t) => ({ ...t, last: null, trail: [], brokenDown: null })) ?? [];
  const out = teams.filter((t) => t.brokenDown).length;
  return (
    <Page hills>
      <View>
        <T k="big">{phase.kind === 'during' ? phase.day.label : phase.kind === 'before' ? `${phase.days} ${phase.days === 1 ? 'day' : 'days'}` : 'That’s a wrap'}</T>
        <T k="soft">{phase.kind === 'during' ? `${longDay(phase.day.date)}. Everything here runs ${content.delay} minutes behind.` : phase.kind === 'before' ? `until the start on ${longDay(phase.first.date)}` : 'Every route is still on the map.'}</T>
      </View>
      {content.notice ? <Card><Rich text={content.notice} /></Card> : null}
      {phase.kind === 'during' && teams.length ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Card style={{ flex: 1, gap: 0 }}><T k="big">{teams.length - out}</T><T k="small">still running</T></Card>
          <Card style={{ flex: 1, gap: 0 }}><T k="big">{out}</T><T k="small">broken down</T></Card>
        </View>
      ) : null}
      <Btn onPress={() => router.push('/map')}>{phase.kind === 'before' ? 'See the map' : phase.kind === 'during' ? 'Watch the map' : 'See the routes'}</Btn>
      <Group title={phase.kind === 'before' ? 'Teams so far' : phase.kind === 'during' ? 'Where they are' : 'The teams'}>
        {teams.length ? <View>{teams.map((t) => (
          <Row key={t.slug} start={<TeamDot no={t.no} down={!!t.brokenDown} />} title={t.team} sub={phase.kind === 'before' ? t.vehicle : `${t.vehicle}. ${teamLine(t, content.days, today)}`}
            onPress={phase.kind === 'before' ? undefined : () => router.push({ pathname: '/map', params: { team: String(t.no), at: String(Date.now()) } })} />
        ))}</View> : <T k="soft">The teams show up here once you have signal.</T>}
      </Group>
    </Page>
  );
}
