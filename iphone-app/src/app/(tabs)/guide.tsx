import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useApp } from '../../lib/store';
import { Icon, Row, T, tap } from '../../ui/kit';
import { Page } from '../../ui/page';
import { C, F } from '../../ui/theme';
import { TOPICS } from '../guide/[topic]';

export default function Guide() {
  const gear = useApp((s) => s.content.gear.length);
  const subs: Record<string, string> = {
    breakdown: 'Four steps, then get back at it', places: 'GPS for every one, all four days', rules: 'Every rule, with search', schedule: 'May 12 to 16, day by day',
    gear: `${gear} things the car has to carry`, contacts: 'Organizers, radio channel, deadlines', privacy: 'What the app saves, and who sees it',
  };
  return (
    <Page hills>
      <View style={{ gap: 6 }}><T k="h1">Guide</T><T k="soft">Saved on this phone. All of it works with no signal.</T></View>
      <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/guide/emergency'); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.red, borderRadius: 18, padding: 18, opacity: pressed ? 0.8 : 1 })}>
        <View style={{ flex: 1 }}><T style={{ fontFamily: F.bold, fontSize: 20, lineHeight: 26, color: '#fff' }}>{TOPICS.emergency}</T><T style={{ color: '#fff' }}>What to do, and your exact location</T></View><Icon name="next" color="#fff" />
      </Pressable>
      <View>{Object.entries(subs).map(([k, sub]) => <Row key={k} title={TOPICS[k as keyof typeof TOPICS]} sub={sub} onPress={() => router.push(`/guide/${k}`)} />)}</View>
    </Page>
  );
}
