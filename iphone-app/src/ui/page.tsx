import { useNavigation } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundBtn } from './kit';

/** The hills behind the main tabs, same as the website. */
export const Hills = () => <Image source={require('../../assets/images/topo.jpg')} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" accessible={false} />;

/** `top` scrolls back up when it changes, so something new at the top gets seen. */
export function Page({ children, hills = false, top }: { children: ReactNode; hills?: boolean; top?: unknown }) {
  const { bottom } = useSafeAreaInsets(), scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [top]);
  return (
    <View style={{ flex: 1 }}>
      {hills ? <Hills /> : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={hills ? 0 : 90}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 20, paddingTop: hills ? 20 : 8, paddingBottom: (hills ? 0 : bottom) + 34, gap: 26 }}>{children}</ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** A close button for pages that slide up. */
export function useCloseButton() {
  const nav = useNavigation();
  useEffect(() => { nav.setOptions({ headerRight: () => <View style={{ marginRight: Platform.OS === 'web' ? 14 : 0 }}><RoundBtn icon="close" label="Close" onPress={() => nav.goBack()} /></View> }); }, [nav]);
}
