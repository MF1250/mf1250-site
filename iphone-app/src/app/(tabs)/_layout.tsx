import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { setDemoSignal } from '../../lib/route';
import { useApp } from '../../lib/store';
import { Icon, RoundBtn, tap, type IconName } from '../../ui/kit';
import { C, F } from '../../ui/theme';

function TopBar() {
  const { top } = useSafeAreaInsets(), { width } = useWindowDimensions(), tight = width < 390, tiny = width < 360;
  const session = useApp((s) => s.session), online = useApp((s) => s.online);
  const fresh = useApp((s) => (s.session?.role === 'org' ? 0 : s.feed?.alerts.filter((a) => a.t > s.seenAlert).length ?? 0));
  const pill = { minHeight: 40, borderRadius: 20, borderWidth: 1, borderColor: '#6b6254', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7 } as const;
  const words = { fontFamily: F.semi, fontSize: 14, color: C.cream } as const;
  return (
    <View style={{ backgroundColor: C.ink, paddingTop: top + 6, paddingBottom: 8, paddingHorizontal: tiny ? 10 : 14, flexDirection: 'row', alignItems: 'center', gap: tiny ? 5 : 8, borderBottomWidth: 1, borderBottomColor: C.edge }}>
      <Image source={require('../../../assets/images/logo.png')} accessibilityLabel="Misfire 1250" style={{ width: tiny ? 60 : 76, height: tiny ? 30 : 38 }} />
      {session?.demo ? <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/example'); }} style={[pill, { borderStyle: 'dashed' }]}><Text maxFontSizeMultiplier={1.1} style={words}>Example</Text></Pressable> : null}
      <View style={{ flex: 1 }} />
      {session?.demo && session.role === 'team'
        ? <Pressable accessibilityRole="switch" accessibilityState={{ checked: online }} accessibilityLabel="Signal" onPress={() => { tap(); setDemoSignal(!online); }} style={pill}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: online ? C.live : '#ff8a4c' }} />{tight ? null : <Text maxFontSizeMultiplier={1.1} style={words}>{online ? 'Signal' : 'No signal'}</Text>}</Pressable>
        : !online ? <View style={pill}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#ff8a4c' }} /><Text maxFontSizeMultiplier={1.1} style={words}>No signal</Text></View> : null}
      <RoundBtn icon="bell" label={fresh ? `Alerts, ${fresh} new` : 'Alerts'} onPress={() => router.push('/alerts')}>
        {fresh ? <View style={{ position: 'absolute', top: 0, right: -1, minWidth: 19, height: 19, borderRadius: 10, backgroundColor: '#c8322b', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text allowFontScaling={false} style={{ color: '#fff', fontFamily: F.bold, fontSize: 12 }}>{fresh}</Text></View> : null}
      </RoundBtn>
      <RoundBtn icon="gear" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
}

export default function TabsLayout() {
  const role = useApp((s) => s.session?.role), { bottom } = useSafeAreaInsets();
  if (!role) return <Redirect href="/" />;
  const tab = (title: string, icon: IconName) => ({ title, tabBarIcon: ({ color }: { color: unknown }) => <Icon name={icon} size={25} color={color as string} /> });
  return (
    <Tabs screenOptions={{
      header: () => <TopBar />, sceneStyle: { backgroundColor: C.ink }, tabBarActiveTintColor: C.sky, tabBarInactiveTintColor: '#c9bfae',
      tabBarStyle: { backgroundColor: C.ink, borderTopColor: C.edge, height: 60 + Math.max(bottom - 6, 0), paddingTop: 5 }, tabBarLabelStyle: { fontFamily: F.semi, fontSize: 12, lineHeight: 16 }, tabBarAllowFontScaling: false,
    }}>
      <Tabs.Screen name="today" options={role === 'team' ? tab('Today', 'today') : role === 'fan' ? tab('Live', 'live') : tab('Event', 'today')} />
      <Tabs.Screen name="map" options={tab('Map', 'map')} />
      <Tabs.Screen name="standings" options={tab('Standings', 'standings')} />
      <Tabs.Screen name="guide" options={tab('Guide', 'guide')} />
    </Tabs>
  );
}
