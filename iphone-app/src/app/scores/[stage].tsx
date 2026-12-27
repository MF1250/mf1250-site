import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { postScores } from '../../lib/organizer';
import { useApp } from '../../lib/store';
import { Btn, CheckRow, T, TeamDot } from '../../ui/kit';
import { attempt } from '../../ui/OrganizerToday';
import { Page } from '../../ui/page';
import { C, F } from '../../ui/theme';

export default function Scores() {
  const stage = Number(useLocalSearchParams<{ stage: string }>().stage);
  const org = useApp((s) => s.org), day = useApp((s) => s.content.days.find((d) => d.number === stage));
  const [typed, setTyped] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(org?.standings.stages[stage] ?? {}).map(([k, v]) => [k, String(v)])));
  const [final, setFinal] = useState(org?.standings.final ?? false), [busy, setBusy] = useState(false);
  if (!org || !day) return <Page><T k="soft">This needs signal and an organizer sign-in.</T></Page>;
  const bad = Object.values(typed).some((v) => v.trim() && !Number.isFinite(Number(v)));
  async function save() {
    setBusy(true);
    const ok = await attempt(() => postScores(stage, Object.fromEntries(org!.teams.map((t) => { const v = typed[t.slug]?.trim(); return [t.slug, v ? Number(v) : null]; })), final));
    setBusy(false);
    if (ok) router.back();
  }
  return (
    <Page>
      <View style={{ gap: 8 }}><T k="h1">{day.label} scores</T><T k="soft">Type each team’s points for this stage, from their onX track and photos. Leave a team blank if it isn’t scored yet.</T></View>
      <View>{org.teams.map((t) => (
        <View key={t.slug} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 }}>
          <TeamDot no={t.no} size={34} /><T k="strong" style={{ flex: 1 }}>{t.team}</T>
          <TextInput accessibilityLabel={`${t.team} points`} value={typed[t.slug] ?? ''} onChangeText={(v) => setTyped({ ...typed, [t.slug]: v.replace(',', '.') })} keyboardType="decimal-pad" keyboardAppearance="dark" placeholder="–" placeholderTextColor="#988d7b" maxLength={7}
            style={{ width: 110, height: 50, borderRadius: 12, borderWidth: 1, borderColor: '#6b6254', backgroundColor: C.panel, color: C.cream, fontFamily: F.rally, fontSize: 21, textAlign: 'right', paddingHorizontal: 14 }} />
        </View>
      ))}</View>
      <CheckRow text="These are the final results, after disputes" on={final} onPress={() => setFinal(!final)} />
      {bad ? <T style={{ color: '#ffa79d' }}>One of those isn’t a number.</T> : null}
      <Btn busy={busy} disabled={bad} onPress={() => void save()}>{`Post ${day.label} scores`}</Btn>
    </Page>
  );
}
