import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { STATUS_META, type ComputedOccurrence, type Status } from '@beira/shared';
import { mediaUrl } from '../api';
import { C } from '../theme';

export function Chip({ label, on, onPress, hint }: { label: string; on: boolean; onPress: () => void; hint?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={[s.chip, on && { backgroundColor: C.mangalSoft, borderColor: C.mangal }]}>
      <Text style={[s.chipT, on && { color: C.mangal }]}>{label}</Text>
      {hint ? <Text style={s.chipH}>{hint}</Text> : null}
    </Pressable>
  );
}

export function StatusPill({ status }: { status: Status }) {
  return <View style={[s.pill, { backgroundColor: STATUS_META[status].color }]}><Text style={s.pillT}>{STATUS_META[status].label}</Text></View>;
}

export function Score({ o, size = 44 }: { o: ComputedOccurrence; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: o.priority.color, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.4 }}>{o.priority.score}</Text></View>;
}

export function Btn({ title, onPress, kind = 'primary', disabled }: { title: string; onPress: () => void; kind?: 'primary' | 'ghost'; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [s.btn, kind === 'ghost' ? s.btnGhost : s.btnPrimary, (pressed || disabled) && { opacity: 0.6 }]}>
      <Text style={[s.btnT, kind === 'ghost' && { color: C.ink }]}>{title}</Text>
    </Pressable>
  );
}

/** Comparação visual Antes / Depois: lado a lado em ecrãs largos, empilhada em ecrãs estreitos. */
export function BeforeAfter({ before, after }: { before?: string; after?: string }) {
  const { width } = useWindowDimensions();
  const row = width >= 600;
  const b = mediaUrl(before), a = mediaUrl(after);
  if (!a) return null;
  const img = { flex: row ? 1 : undefined, width: row ? undefined : '100%', aspectRatio: 16 / 10, borderRadius: 12, backgroundColor: C.sal } as const;
  return (
    <View style={{ flexDirection: row ? 'row' : 'column', gap: 10 }}>
      <View style={{ flex: row ? 1 : undefined }}><Text style={s.cap}>Antes</Text>{b ? <Image source={{ uri: b }} style={img} resizeMode="cover" accessibilityLabel="Foto antes da intervenção" /> : null}</View>
      <View style={{ flex: row ? 1 : undefined }}><Text style={[s.cap, { color: C.mangal }]}>Depois</Text><Image source={{ uri: a }} style={img} resizeMode="cover" accessibilityLabel="Foto depois da intervenção" /></View>
    </View>
  );
}

const s = StyleSheet.create({
  chip: { borderWidth: 1, borderColor: C.linha, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  chipT: { fontWeight: '700', color: C.ink, fontSize: 14 }, chipH: { color: '#4b6670', fontSize: 11, marginTop: 2 },
  pill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }, pillT: { color: '#fff', fontWeight: '700', fontSize: 12 },
  btn: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: C.mangal }, btnGhost: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.linha }, btnT: { color: '#fff', fontWeight: '800', fontSize: 15 },
  cap: { fontWeight: '700', marginBottom: 4, color: C.ink }
});
