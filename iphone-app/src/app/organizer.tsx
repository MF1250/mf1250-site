import { router } from 'expo-router';
import { useState } from 'react';
import { organize, showExample } from '../lib/session';
import { Btn, buzz, Field, LinkBtn, T } from '../ui/kit';
import { Page } from '../ui/page';

export default function Organizer() {
  const [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const enter = () => { router.dismissAll(); router.replace('/today'); };
  async function go() {
    setBusy(true); setError('');
    try { await organize(password.trim()); buzz('Success'); enter(); }
    catch (e) { setError((e as Error).message); buzz('Warning'); }
    finally { setBusy(false); }
  }
  return (
    <Page>
      <T k="h1">Organizer sign-in</T>
      <Field label="Password" hint="The same one as the live tracking page." value={password} onChangeText={(t) => { setPassword(t); setError(''); }} error={error} secureTextEntry autoCapitalize="none" autoCorrect={false} textContentType="password" returnKeyType="go" onSubmitEditing={() => void go()} />
      <Btn busy={busy} disabled={password.trim().length < 6} onPress={() => void go()}>Sign in</Btn>
      <LinkBtn onPress={() => { showExample('org'); enter(); }}>See the organizer side with example teams</LinkBtn>
    </Page>
  );
}
