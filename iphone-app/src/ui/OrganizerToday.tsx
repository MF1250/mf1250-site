import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNow } from '../lib/clock';
import { clearTrouble, markDown, sendAlert } from '../lib/organizer';
import { useApp } from '../lib/store';
import { refreshLive } from '../lib/sync';
import { longDay, montanaDay, phaseOf, when } from '../lib/time';
import type { Team, Trouble } from '../lib/types';
import { PLAN_WORDS } from '../lib/words';
import { ask, say } from './ask';
import { Btn, buzz, Card, Field, Group, LinkBtn, Row, T, Tabs, TeamDot } from './kit';
import { Page } from './page';
import { C } from './theme';

/** Runs something that needs signal, and says so if it doesn't work. */
export async function attempt(work: () => Promise<void>): Promise<boolean> {
  try { await work(); buzz('Success'); return true; }
  catch (e) { buzz('Warning'); say('That didn’t go through', (e as Error).message); return false; }
}

function Report({ team, report, today }: { team: Team; report: Trouble; today: string | null }) {
  const now = useNow(), [busy, setBusy] = useState(false);
  const down = useApp((s) => s.live.all?.teams.find((t) => t.no === team.no)?.brokenDown);
  const run = async (work: () => Promise<void>) => { setBusy(true); await attempt(work); setBusy(false); };
  return (
    <Card style={{ backgroundColor: C.redDeep, borderColor: '#9c342c' }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><TeamDot no={team.no} /><View style={{ flex: 1 }}><T k="strong">{team.team}</T><T k="small">{when(report.t, now)}</T></View></View>
      <T>{PLAN_WORDS[report.plan]}.{report.note ? ` “${report.note}”` : ''}</T>
      {report.ll ? <Row title={`${report.ll[1].toFixed(5)}, ${report.ll[0].toFixed(5)}`} sub="Show on the map" onPress={() => router.push({ pathname: '/map', params: { ll: report.ll!.join(','), team: String(team.no), at: String(Date.now()) } })} /> : <T k="small">Their phone didn’t have a GPS spot.</T>}
      <View style={{ gap: 10 }}>
        {today && !down ? <Btn tone="cream" busy={busy} onPress={() => void run(() => markDown(today, team.no, true))}>Show as broken down</Btn> : null}
        {down ? <Btn tone="cream" busy={busy} onPress={() => void run(() => markDown(down, team.no, false))}>They’re running again</Btn> : null}
        <Btn tone="ghost" busy={busy} onPress={() => void run(() => clearTrouble(team.slug, report.t))}>Handled, clear this</Btn>
      </View>
    </Card>
  );
}

function SendAlert() {
  const [text, setText] = useState(''), [to, setTo] = useState<'everyone' | 'teams'>('everyone'), [busy, setBusy] = useState(false);
  async function send() {
    const words = text.trim();
    if (!await ask('Send this alert?', `${to === 'teams' ? 'Teams' : 'Everyone with the app'} will see:\n\n${words}`, 'Send')) return;
    setBusy(true);
    if (await attempt(() => sendAlert(words, to))) setText('');
    setBusy(false);
  }
  return (
    <Group title="Send an alert" gap={12}>
      <Tabs items={[{ v: 'everyone' as const, t: 'Everyone' }, { v: 'teams' as const, t: 'Teams only' }]} value={to} onChange={setTo} />
      <Field label="Message" value={text} onChangeText={setText} multiline maxLength={400} placeholder="Hideout 3 is open. Check in with us when you roll in." style={{ minHeight: 104, textAlignVertical: 'top' }} />
      <Btn busy={busy} disabled={!text.trim()} onPress={() => void send()}>{to === 'teams' ? 'Send to teams' : 'Send to everyone'}</Btn>
    </Group>
  );
}

export function OrganizerToday() {
  const now = useNow(30000), content = useApp((s) => s.content), org = useApp((s) => s.org), all = useApp((s) => s.live.all);
  const [open, setOpen] = useState<string | null>(null), [copied, setCopied] = useState(false);
  const phase = phaseOf(now, content.days), today = phase.kind === 'during' ? phase.day.date : null, out = all?.teams.filter((t) => t.brokenDown).length ?? 0;
  useEffect(() => { void refreshLive('all'); }, [now]);
  const reports = org ? Object.entries(org.trouble).flatMap(([slug, r]) => { const t = org.teams.find((x) => x.slug === slug); return t ? [{ t, r }] : []; }) : [];
  return (
    <Page hills>
      <View>
        <T k="big">{phase.kind === 'during' ? phase.day.label : phase.kind === 'before' ? `${phase.days} days` : 'After'}</T>
        <T k="soft">{phase.kind === 'during' ? `${longDay(phase.day.date)}. ${all ? `${all.teams.length - out} running, ${out} broken down.` : ''}` : phase.kind === 'before' ? `until the start on ${longDay(phase.first.date)}` : 'Post the last scores, then mark them final.'}</T>
      </View>
      {org ? null : <Card><T k="soft">Waiting for signal to load the organizer side.</T></Card>}
      {reports.length ? <Group title="Car trouble" gap={10}>{reports.map(({ t, r }) => <Report key={t.slug} team={t} report={r} today={today && montanaDay(now)} />)}</Group> : null}
      <SendAlert />
      <Group title="Post scores">
        <View>{content.days.map((d) => {
          const n = Object.keys(org?.standings.stages[d.number] ?? {}).length;
          return <Row key={d.number} title={d.label} sub={n ? `${n} of ${org!.teams.length} teams scored` : 'Not posted yet'} onPress={() => router.push(`/scores/${d.number}`)} />;
        })}</View>
      </Group>
      <Group title="Teams and codes">
        <T k="soft">Tap a team for its private code. Send it only to that team’s captain.</T>
        <View>{org?.teams.map((t) => {
          const seen = all?.teams.find((x) => x.slug === t.slug), code = org.codes[t.slug] ?? '', shown = open === t.slug;
          return (
            <View key={t.slug}>
              <Row start={<TeamDot no={t.no} down={!!seen?.brokenDown} />} title={t.team} onPress={() => { setOpen(shown ? null : t.slug); setCopied(false); }}
                sub={seen?.last ? `Last spot ${when(seen.last.t, now)}${seen.battery != null ? `, phone at ${seen.battery}%` : ''}` : 'Phone not connected yet'} />
              {shown ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingLeft: 51 }}>
                <T k="num" selectable style={{ fontSize: 26, lineHeight: 32 }}>{code.slice(0, 4)}-{code.slice(4)}</T>
                <LinkBtn onPress={() => { void Clipboard.setStringAsync(`${code.slice(0, 4)}-${code.slice(4)}`); setCopied(true); }}>{copied ? 'Copied' : 'Copy'}</LinkBtn>
              </View> : null}
            </View>
          );
        })}</View>
      </Group>
    </Page>
  );
}
