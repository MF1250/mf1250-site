import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { joinTeam, startPractice, tidyCode } from '../lib/session';
import { Btn, buzz, Field, Group, T } from '../ui/kit';
import { Page } from '../ui/page';
import { F } from '../ui/theme';

export default function Code() {
  const [code, setCode] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const typed = tidyCode(code);
  async function go() {
    setBusy(true); setError('');
    try { await joinTeam(typed); buzz('Success'); router.dismissAll(); router.replace('/today'); }
    catch (e) { setError((e as Error).message); buzz('Warning'); }
    finally { setBusy(false); }
  }
  return (
    <Page>
      <View style={{ gap: 16 }}>
        <T k="h1">What’s your team code?</T>
        <T k="soft">The organizers send one to each captain. Use it on the phone that stays in the car.</T>
        {/* Shown exactly as typed. Adding the dash while someone types moves the cursor and scrambles the code. */}
        <Field testID="team-code" label="Team code" value={code} onChangeText={(t) => { setCode(t); setError(''); }} error={error}
          autoCapitalize="characters" autoCorrect={false} autoComplete="off" autoFocus placeholder="ABCD-2345" returnKeyType="go" onSubmitEditing={() => typed.length === 8 && void go()}
          style={{ fontFamily: F.rally, fontSize: 28, minHeight: 66, letterSpacing: 1 }} />
        <Btn busy={busy} disabled={typed.length < 8} onPress={() => void go()}>Join the team</Btn>
      </View>
      <Group title="No code yet?" gap={10}>
        <T k="soft">Take a practice drive. The app records your route for real and keeps it on this phone only.</T>
        <Btn tone="ghost" onPress={() => { startPractice(); router.dismissAll(); router.replace('/today'); }}>Take a practice drive</Btn>
      </Group>
    </Page>
  );
}
