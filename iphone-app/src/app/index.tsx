import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MOCKUP } from '../lib/mockup';
import { follow, showExample } from '../lib/session';
import { useApp } from '../lib/store';
import { Btn, LinkBtn, T } from '../ui/kit';
import type { Role } from '../lib/types';
import { C } from '../ui/theme';

export default function Welcome() {
  const signedIn = useApp((s) => !!s.session), dates = useApp((s) => s.content.dates);
  const { top, bottom } = useSafeAreaInsets(), { height } = useWindowDimensions();
  const example = (role: Role) => { showExample(role); router.replace('/today'); };
  if (signedIn) return <Redirect href="/today" />;
  return (
    <ScrollView style={{ backgroundColor: C.ink }} contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
      <StatusBar style="dark" />
      <View style={{ backgroundColor: C.paper, paddingTop: top + 20, paddingHorizontal: 24, gap: 16, flexGrow: 1 }}>
        <Image source={require('../../assets/images/logo.png')} accessibilityLabel="Misfire 1250" style={{ width: 152, height: 76 }} />
        <T k="h1" style={{ color: C.dark, fontSize: 36, lineHeight: 40 }}>1,250 miles in a car you don’t trust.</T>
        <T k="num" style={{ color: C.dark, fontSize: 21 }}>{dates}</T>
        <View style={{ flexGrow: 1, minHeight: Math.max(150, height * 0.26), marginHorizontal: -24, overflow: 'hidden' }}>
          <Image source={require('../../assets/images/hero.jpg')} accessibilityLabel="Three old trucks in the air over red dirt" resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />
        </View>
      </View>
      <View style={{ padding: 20, paddingBottom: bottom + 12, gap: 11 }}>
        <Btn onPress={() => (MOCKUP ? example('team') : router.push('/code'))}>I’m on a team</Btn>
        <Btn tone="ghost" onPress={() => { if (MOCKUP) return example('fan'); follow(); router.replace('/today'); }}>I’m following along</Btn>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <LinkBtn color={C.soft} onPress={() => example('team')}>See an example day</LinkBtn>
          <LinkBtn color={C.soft} onPress={() => (MOCKUP ? example('org') : router.push('/organizer'))}>Organizer sign-in</LinkBtn>
        </View>
      </View>
    </ScrollView>
  );
}
