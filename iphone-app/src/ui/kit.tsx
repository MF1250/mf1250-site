// The pieces every screen is made of.
import * as Haptics from 'expo-haptics';
import { Fragment, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { open } from '../lib/open';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import type { Place } from '../lib/types';
import { C, F, teamColor } from './theme';

export const tap = () => { if (Platform.OS !== 'web') void Haptics.selectionAsync(); };
export const buzz = (kind: 'Success' | 'Warning') => { if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType[kind]); };

/* ---------- words ---------- */
const kinds = StyleSheet.create({
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.cream },
  soft: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.soft },
  small: { fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.soft },
  strong: { fontFamily: F.semi, fontSize: 17, lineHeight: 22, color: C.cream },
  h1: { fontFamily: F.light, fontSize: 34, lineHeight: 38, letterSpacing: -0.6, color: C.cream },
  h2: { fontFamily: F.semi, fontSize: 21, lineHeight: 26, color: C.cream },
  big: { fontFamily: F.rally, fontSize: 48, lineHeight: 50, letterSpacing: -1.6, color: C.cream },
  num: { fontFamily: F.rally, fontSize: 23, lineHeight: 27, letterSpacing: -0.6, color: C.cream },
});
export type Kind = keyof typeof kinds;
export function T({ k = 'body', style, ...p }: TextProps & { k?: Kind }) {
  const heading = k === 'h1' || k === 'h2' || k === 'big';
  return <Text maxFontSizeMultiplier={k === 'big' ? 1.2 : 1.5} accessibilityRole={heading ? 'header' : undefined} {...p} style={[kinds[k], style]} />;
}

/** Text from the website: blank lines, "- " lists, **bold** and [links](address). */
export function Rich({ text, k = 'body', style }: { text: string; k?: Kind; style?: StyleProp<TextStyle> }) {
  const inline = (s: string) => s.split(/(\*\*.+?\*\*|\[.+?\]\(.+?\))/g).map((part, i) => {
    const link = /^\[(.+?)\]\((.+?)\)$/.exec(part);
    if (part.startsWith('**')) return <Text key={i} style={{ fontFamily: F.bold }}>{part.slice(2, -2)}</Text>;
    if (link) {
      const url = new URL(link[2]!, 'https://mf1250.com/x/').href;
      return <Text key={i} accessibilityRole="link" style={{ color: C.sky, textDecorationLine: 'underline' }} onPress={() => open(url)}>{link[1]}</Text>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
  return (
    <View style={{ gap: 10 }}>
      {text.split(/\n\s*\n/).filter((b) => b.trim()).map((block, i) => (block.trim().startsWith('- ')
        ? <View key={i} style={{ gap: 6 }}>{block.trim().split('\n').map((l, j) => (
          <View key={j} style={{ flexDirection: 'row', gap: 10 }}><T k={k} style={style}>•</T><T k={k} style={[{ flex: 1 }, style]}>{inline(l.replace(/^\s*- /, ''))}</T></View>))}</View>
        : <T key={i} k={k} style={style}>{inline(block.trim())}</T>))}
    </View>
  );
}

/* ---------- icons ---------- */
const ICONS = {
  today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', live: 'M12 12h.01M8 16a6 6 0 010-8M16 8a6 6 0 010 8M5 19a10 10 0 010-14M19 5a10 10 0 010 14',
  map: 'M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20', standings: 'M5 20V11h4v9M10 20V5h4v15M15 20v-6h4v6',
  guide: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11', bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', me: 'M12 3v3M12 18v3M3 12h3M18 12h3M12 7a5 5 0 100 10 5 5 0 000-10z',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5', share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
} as const;
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, size = 24, color = C.cream, width = 1.9 }: { name: IconName; size?: number; color?: string; width?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={ICONS[name]} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);

const SHAPES = {
  Easy: ['M-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0', '#84d400', '#111', 3], Medium: ['M-11 -8a3 3 0 0 1 3 -3h16a3 3 0 0 1 3 3v16a3 3 0 0 1 -3 3h-16a3 3 0 0 1 -3 -3z', '#ffd400', '#111', 3],
  Hard: ['M0 -13.5L13.5 0L0 13.5L-13.5 0z', '#ff2a1a', '#fff', 3], hideout: ['M0 -13L13.5 11H-13.5z', '#ffffff', '#111', 8],
} as const;
/** The same badge the Map/Event Plan uses. */
export function Badge({ place, size = 36 }: { place: Place; size?: number }) {
  if (place.kind === 'hq') return <View style={{ width: size, alignItems: 'center' }}><Text style={s.hq}>HQ</Text></View>;
  const [d, fill, ink, y] = SHAPES[place.kind === 'hideout' ? 'hideout' : place.difficulty ?? 'Easy'];
  return (
    <Svg width={size} height={size} viewBox="-15 -15 30 30">
      <Path d={d} fill={fill} stroke="#111" strokeWidth={1.6} />
      <SvgText y={y} textAnchor="middle" fontSize={8.5} fontFamily={F.bold} fill={ink}>{place.code}</SvgText>
    </Svg>
  );
}
export const TeamDot = ({ no, size = 38, down = false }: { no: number; size?: number; down?: boolean }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: down ? '#4a4742' : teamColor(no), borderWidth: down ? 2 : 0, borderColor: '#ff6a5c' }}>
    <Text allowFontScaling={false} style={{ color: '#fff', fontFamily: F.bold, fontSize: size * 0.42 }}>{no}</Text>
  </View>
);

/* ---------- controls ---------- */
type Tone = 'blue' | 'cream' | 'ghost' | 'red';
const TONES: Record<Tone, { bg: string; ink: string; edge: string }> = {
  blue: { bg: C.blue, ink: '#fff', edge: C.blueEdge }, cream: { bg: C.cream, ink: C.dark, edge: C.cream },
  ghost: { bg: 'transparent', ink: C.cream, edge: '#8d8371' }, red: { bg: '#7d211b', ink: '#fff', edge: '#a83a31' },
};
export function Btn({ children, onPress, tone = 'blue', busy = false, disabled = false, icon, style }: {
  children: string; onPress: () => void; tone?: Tone; busy?: boolean; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>;
}) {
  const t = TONES[tone], off = busy || disabled;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: off, busy }} disabled={off} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.btn, { backgroundColor: t.bg, borderColor: t.edge, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }, style]}>
      {busy ? <ActivityIndicator color={t.ink} /> : icon ? <Icon name={icon} size={22} color={t.ink} /> : null}
      <Text maxFontSizeMultiplier={1.3} style={[s.btnText, { color: t.ink }]}>{children}</Text>
    </Pressable>
  );
}
export function LinkBtn({ children, onPress, color = C.sky }: { children: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => { tap(); onPress(); }} hitSlop={6} style={({ pressed }) => [s.link, pressed && { opacity: 0.6 }]}>
      <Text maxFontSizeMultiplier={1.4} style={{ fontFamily: F.semi, fontSize: 16, color, textDecorationLine: 'underline' }}>{children}</Text>
    </Pressable>
  );
}
export function RoundBtn({ icon, label, onPress, children }: { icon: IconName; label: string; onPress: () => void; children?: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s.round, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={22} />{children}
    </Pressable>
  );
}
/** A line in a list. `end` is what shows at the right; an arrow by default when it can be tapped. */
export function Row({ start, title, sub, end, onPress, label }: { start?: ReactNode; title: string; sub?: string; end?: ReactNode; onPress?: () => void; label?: string }) {
  const inside = (
    <>
      {start}
      <View style={{ flex: 1, gap: 1 }}><T k="strong">{title}</T>{sub ? <T k="small">{sub}</T> : null}</View>
      {end ?? (onPress ? <Icon name="next" size={20} color={C.faint} /> : null)}
    </>
  );
  if (!onPress) return <View style={s.row}>{inside}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}>{inside}</Pressable>;
}
export function CheckRow({ text, on, onPress }: { text: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s.row, { minHeight: 52 }, pressed && { opacity: 0.6 }]}>
      <View style={[s.box, on && { backgroundColor: C.blueEdge, borderColor: C.blueEdge }]}>{on ? <Icon name="check" size={17} color="#fff" width={3} /> : null}</View>
      <T style={{ flex: 1, color: on ? C.faint : C.cream }}>{text}</T>
    </Pressable>
  );
}
export function Tabs<V extends string | number>({ items, value, onChange, dark = false }: { items: { v: V; t: string }[]; value: V; onChange: (v: V) => void; dark?: boolean }) {
  return (
    <View accessibilityRole="tablist" style={[s.tabs, dark && { backgroundColor: 'rgba(18,17,15,0.95)' }]}>
      {items.map(({ v, t }) => (
        <Pressable key={String(v)} accessibilityRole="tab" accessibilityState={{ selected: v === value }} onPress={() => { tap(); onChange(v); }} style={[s.tab, v === value && { backgroundColor: C.cream }]}>
          <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 15, color: v === value ? C.dark : C.soft }}>{t}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Field({ label, hint, error, style, ...p }: TextInputProps & { label: string; hint?: string; error?: string }) {
  return (
    <View style={{ gap: 8 }}>
      <T k="strong">{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor="#988d7b" keyboardAppearance="dark" selectionColor={C.sky} {...p} style={[s.field, error ? { borderColor: C.redEdge } : null, style]} />
      {error ? <T k="small" accessibilityLiveRegion="polite" style={{ color: '#ffa79d' }}>{error}</T> : hint ? <T k="small">{hint}</T> : null}
    </View>
  );
}
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>;
export const Group = ({ title, children, gap = 6 }: { title: string; children: ReactNode; gap?: number }) => <View style={{ gap }}><T k="h2">{title}</T>{children}</View>;
export const Steps = ({ items }: { items: string[] }) => (
  <View>{items.map((t, i) => <View key={i} style={[s.row, { alignItems: 'flex-start', paddingVertical: 14 }]}><T k="num" style={{ width: 28, color: C.tan }}>{i + 1}</T><View style={{ flex: 1 }}><Rich text={t} style={{ fontSize: 17, lineHeight: 24 }} /></View></View>)}</View>
);

const s = StyleSheet.create({
  btn: { minHeight: 54, borderRadius: 27, borderWidth: 1, paddingHorizontal: 22, paddingVertical: 12, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.semi, fontSize: 17, textAlign: 'center', flexShrink: 1 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(233,225,211,0.1)', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(233,225,211,0.3)' },
  box: { width: 27, height: 27, borderRadius: 8, borderWidth: 1.5, borderColor: '#8d8371', alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: C.panel },
  tab: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  field: { minHeight: 54, borderRadius: 14, borderWidth: 1, borderColor: '#6b6254', backgroundColor: C.panel, color: C.cream, fontFamily: F.body, fontSize: 17, paddingHorizontal: 16, paddingVertical: 12 },
  card: { backgroundColor: 'rgba(27,25,22,0.95)', borderWidth: 1, borderColor: C.edge, borderRadius: 18, padding: 16, gap: 12 },
  hq: { backgroundColor: C.blue, color: '#fff', borderColor: '#fff', borderWidth: 2, borderRadius: 7, overflow: 'hidden', fontFamily: F.bold, fontSize: 12, paddingHorizontal: 5, paddingVertical: 2 },
});
