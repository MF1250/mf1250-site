import { useNavigation } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundBtn } from './kit';

/** The hills behind the main tabs, same as the website. */
export const Hills = () => <Image source={require('../../assets/images/topo.jpg')} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" accessible={false} />;

export function Page({ children, hills = false }: { children: ReactNode; hills?: boolean }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      {hills ? <Hills /> : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={hills ? 0 : 90}>
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 20, paddingTop: hills ? 20 : 8, paddingBottom: (hills ? 0 : bottom) + 34, gap: 26 }}>{children}</ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** A close button for pages that slide up. */
export function useCloseButton() {
  const nav = useNavigation();
  useEffect(() => { nav.setOptions({ headerRight: () => <RoundBtn icon="close" label="Close" onPress={() => nav.goBack()} /> }); }, [nav]);
}
