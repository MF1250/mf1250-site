import { router } from 'expo-router';
import { leave, showExample } from '../lib/session';
import { useApp } from '../lib/store';
import { Btn, Group, T, Tabs } from '../ui/kit';
import { Page, useCloseButton } from '../ui/page';

export default function Example() {
  useCloseButton();
  const role = useApp((s) => s.session?.role ?? 'team');
  return (
    <Page>
      <T k="soft">It’s Friday afternoon of Day 3. The teams, scores and messages are made up. The roads, waypoints and rules are real. Nothing you do here is sent anywhere.</T>
      <Group title="See it as" gap={10}>
        <Tabs items={[{ v: 'team' as const, t: 'A team' }, { v: 'fan' as const, t: 'A follower' }, { v: 'org' as const, t: 'An organizer' }]} value={role} onChange={(r) => { showExample(r); router.back(); router.navigate('/today'); }} />
      </Group>
      <Btn tone="ghost" onPress={() => { void leave().then(() => { router.dismissAll(); router.replace('/'); }); }}>Leave the example</Btn>
    </Page>
  );
}
