import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import { open } from '../lib/open';
import { leave } from '../lib/session';
import { useApp } from '../lib/store';
import { ask } from '../ui/ask';
import { Btn, Row, T } from '../ui/kit';
import { Page, useCloseButton } from '../ui/page';

const LOCATION = { always: 'Always. Recording works with the screen off.', while: 'Only while using the app. Change it to Always.', none: 'Off. The app can’t record.', unknown: 'Not asked yet' };

export default function Settings() {
  useCloseButton();
  const session = useApp((s) => s.session), rec = useApp((s) => s.recorder);
  if (!session) return null;
  const team = session.role === 'team' && !session.demo;
  const who = session.demo ? 'Looking at the example day' : session.practice ? 'Practice drive' : session.role === 'team' ? session.team!.team : session.role === 'org' ? 'Organizer' : 'Following along';
  async function out() {
    const warn = team ? `Recording stops.${rec.waiting ? ' Part of your route hasn’t been sent yet, and it won’t send after this.' : ''} What you’ve driven stays on this phone.` : 'You can sign back in any time.';
    if (session!.demo || await ask('Leave this screen?', warn, 'Leave')) { await leave(); router.dismissAll(); router.replace('/'); }
  }
  return (
    <Page>
      <View style={{ gap: 6 }}><T k="h1">{who}</T>{session.team?.vehicle ? <T k="soft">{session.team.vehicle}</T> : null}</View>
      <View>
        {session.role === 'team' ? <Row title="Your route" sub={rec.on ? 'Recording now' : 'Not recording'} onPress={() => router.replace('/recording')} /> : null}
        {team ? <Row title="Location" sub={LOCATION[rec.permission]} onPress={() => void Linking.openSettings()} /> : null}
        <Row title="Privacy and fine print" onPress={() => { router.back(); router.push('/guide/privacy'); }} />
        <Row title="Contact the organizers" sub="mf1250.com/contact" onPress={() => open('https://mf1250.com/contact/')} />
      </View>
      <Btn tone="ghost" onPress={() => void out()}>{session.demo ? 'Leave the example' : session.role === 'fan' ? 'Back to the first screen' : 'Sign out'}</Btn>
      <T k="small">Version {Constants.expoConfig?.version}</T>
    </Page>
  );
}
