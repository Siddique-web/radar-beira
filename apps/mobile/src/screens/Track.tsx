import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_META, STATUS_META, type ComputedOccurrence } from '@beira/shared';
import { getOccurrence } from '../api';
import { BeforeAfter, Btn, Score, StatusPill } from '../components/Bits';
import { C } from '../theme';

export default function Track({ items, initial, onClose }: { items: ComputedOccurrence[]; initial?: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState(initial ?? '');
  const [protocol, setProtocol] = useState(initial ?? '');
  const [fetched, setFetched] = useState<ComputedOccurrence | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const search = async (p: string) => {
    if (!p.trim()) return;
    setBusy(true); setError(''); setFetched(null);
    try { const o = await getOccurrence(p); setFetched(o); setProtocol(o.protocol); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  useEffect(() => { if (initial) void search(initial); }, [initial]);

  const o = items.find((x) => x.protocol === protocol) ?? fetched; // estado em tempo real via Socket.IO

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.sal }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.head, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={onClose} accessibilityRole="button"><Text style={s.back}>‹ Voltar</Text></Pressable>
        <Text style={s.title}>Consultar protocolo</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, gap: 14, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={input} onChangeText={setInput} autoCapitalize="characters" placeholder="BEI-2026-0001" style={s.input} onSubmitEditing={() => search(input)} />
          <Btn title="Consultar" onPress={() => search(input)} />
        </View>
        {busy && <ActivityIndicator color={C.mangal} />}
        {error ? <Text style={s.err}>{error}</Text> : null}
        {o && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Score o={o} size={52} />
              <View style={{ flex: 1, gap: 4 }}><Text style={s.big}>{o.protocol}</Text><Text style={{ color: C.ink }}>{CATEGORY_META[o.category].label} · {o.neighborhood}</Text><StatusPill status={o.status} /></View>
            </View>
            <Text style={{ color: C.ink, fontSize: 15 }}>{o.description}</Text>
            {o.status === 'RESOLVIDO' && o.resolutionPhotoUrl ? <BeforeAfter before={o.photoUrl} after={o.resolutionPhotoUrl} /> : null}
            <Text style={s.h}>Histórico</Text>
            {[...o.history].reverse().map((h, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
                <View style={[s.dot, { backgroundColor: STATUS_META[h.status].color }]} />
                <View style={{ flex: 1, gap: 2 }}><Text style={{ fontWeight: '800', color: C.ink }}>{STATUS_META[h.status].label}</Text><Text style={{ color: '#4b6670', fontSize: 12 }}>{new Date(h.at).toLocaleString('pt-PT')}</Text>{h.note ? <Text style={{ color: C.ink }}>{h.note}</Text> : null}</View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { backgroundColor: C.ink, paddingHorizontal: 14, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { color: '#fff', fontSize: 16, fontWeight: '700' }, title: { color: '#fff', fontWeight: '800', fontSize: 17 },
  input: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: C.linha, borderRadius: 12, paddingHorizontal: 12, fontSize: 16, color: C.ink },
  err: { backgroundColor: '#FEE2E2', color: '#B91C1C', padding: 12, borderRadius: 10 },
  big: { fontSize: 20, fontWeight: '800', color: C.ink }, h: { fontWeight: '800', fontSize: 16, color: C.ink },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 }
});
