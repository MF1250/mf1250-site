import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { now } from '../lib/clock';
import type { LonLat } from '../lib/geo';
import { whereAmI } from '../lib/gps';
import { app, update } from '../lib/store';
import { queueMessage } from '../lib/sync';
import type { Plan, Trouble } from '../lib/types';
import { PLAN_WORDS } from '../lib/words';
import { Btn, buzz, Card, Field, LinkBtn, T, tap } from '../ui/kit';
import { Page, useCloseButton } from '../ui/page';
import { C } from '../ui/theme';

export default function CarTrouble() {
  useCloseButton();
  const [plan, setPlan] = useState<Plan>('fixing'), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const { session, recorder, online } = app(), last = recorder.last;
    // The recorder's latest spot is instant. Without one, wait a few seconds for GPS, then go without.
    const fresh = (seconds: number): LonLat | null => (last && now() - last[0] < seconds ? [last[1], last[2]] : null);
    const wait = new Promise<null>((done) => setTimeout(() => done(null), 8000));
    const fix = session?.demo || fresh(60) ? null : await Promise.race([whereAmI().catch(() => null), wait]);
    const ll = fix ? [fix.lon, fix.lat] as LonLat : fresh(1800);
    const report: Trouble = { t: Math.floor(now()), plan, note: note.trim(), ll };
    update({ trouble: { report, sent: !!session?.demo && online } });
    queueMessage({ action: 'trouble', ...report });
    buzz('Success');
    router.back();
  }
  return (
    <Page>
      <View style={{ gap: 8 }}><T k="h1">What’s the plan?</T><T k="soft">The organizers get your answer and your location. With no signal, it’s saved and sends by itself later.</T></View>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>{(Object.keys(PLAN_WORDS) as Plan[]).map((p) => (
        <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: plan === p }} onPress={() => { tap(); setPlan(p); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, borderRadius: 16, borderWidth: 1.5, borderColor: plan === p ? C.sky : '#5a5346', backgroundColor: plan === p ? '#122746' : 'transparent', paddingHorizontal: 16, paddingVertical: 10 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: plan === p ? C.sky : '#8d8371', alignItems: 'center', justifyContent: 'center' }}>{plan === p ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.sky }} /> : null}</View>
          <T k="strong" style={{ flex: 1 }}>{PLAN_WORDS[p]}</T>
        </Pressable>
      ))}</View>
      <Field label="Anything else? (optional)" value={note} onChangeText={setNote} multiline maxLength={300} placeholder="Water pump’s gone. We need one for a 5.7 Vortec." style={{ minHeight: 88, textAlignVertical: 'top' }} />
      <Btn tone="red" busy={busy} onPress={() => void send()}>Tell the organizers</Btn>
      <Card style={{ gap: 4 }}><T k="strong">Is someone hurt or in danger?</T><T k="soft">This message isn’t a call for help. Call 911 or use a satellite SOS first.</T><LinkBtn onPress={() => { router.back(); router.push('/guide/emergency'); }}>Show what to do and where I am</LinkBtn></Card>
    </Page>
  );
}
