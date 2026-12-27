import { useState } from 'react';
import { View } from 'react-native';
import { useNow } from '../../lib/clock';
import { lastStage, points, rank } from '../../lib/scores';
import { useApp } from '../../lib/store';
import { when } from '../../lib/time';
import { Card, Rich, Row, T, Tabs, TeamDot } from '../../ui/kit';
import { Page } from '../../ui/page';
import { C } from '../../ui/theme';

export default function Standings() {
  const [stage, setStage] = useState(0), [open, setOpen] = useState<string | null>(null), now = useNow(60000);
  const feed = useApp((s) => s.feed), days = useApp((s) => s.content.days), prize = useApp((s) => s.content.prize), me = useApp((s) => s.session?.team?.slug), all = useApp((s) => s.live.all);
  const through = feed ? lastStage(feed) : 0, posted = days.filter((d) => feed?.standings.stages[d.number]);
  return (
    <Page hills>
      <View style={{ gap: 6 }}>
        <T k="h1">Standings</T>
        <T k="soft">{!feed ? 'Standings load once you have signal.' : !through ? 'No scores yet. The organizers post them here after each stage.' : feed.standings.final ? 'Final results.' : `Scored through Day ${through}, posted ${when(feed.standings.updated ?? now, now).replace('Yesterday', 'yesterday')}. Unofficial until the event is over and disputes are settled.`}</T>
      </View>
      {feed && through ? (
        <>
          {posted.length > 1 ? <Tabs items={[{ v: 0, t: 'Overall' }, ...posted.map((d) => ({ v: d.number, t: d.label }))]} value={stage} onChange={(v) => { setStage(v); setOpen(null); }} /> : null}
          <View>{rank(feed, stage).map((r) => {
            const down = !!all?.teams.find((t) => t.slug === r.slug)?.brokenDown, more = open === r.slug;
            return (
              <View key={r.slug}>
                <Row start={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><T k="num" style={{ width: 32, color: r.rank < 4 ? C.cream : C.faint }}>{r.rank}</T><TeamDot no={r.no} size={34} down={down} /></View>}
                  title={`${r.team}${r.slug === me ? ' (you)' : ''}`} sub={`${r.vehicle}${down ? '. Broken down' : ''}`} end={<T k="num">{points(r.total)}</T>}
                  onPress={stage ? undefined : () => setOpen(more ? null : r.slug)} label={`${r.rank}, ${r.team}, ${r.total} points`} />
                {more ? <View style={{ paddingLeft: 42, paddingVertical: 12, gap: 7 }}>{posted.map((d) => <View key={d.number} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T k="soft">{d.label}</T><T k="strong">{r.stages[d.number] === undefined ? 'Not scored' : points(r.stages[d.number]!)}</T></View>)}</View> : null}
              </View>
            );
          })}</View>
        </>
      ) : null}
      <Card><T k="strong">The prize pot</T><Rich text={prize.intro} k="soft" /></Card>
    </Page>
  );
}
