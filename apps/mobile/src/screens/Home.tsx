import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME, BEIRA_CENTER, CATEGORY_META, isOpenStatus, type ComputedOccurrence } from '@beira/shared';
import { confirmOccurrence } from '../api';
import { Btn, Score, StatusPill } from '../components/Bits';
import { C } from '../theme';

interface Props { items: ComputedOccurrence[]; online: boolean; live: boolean; pending: number; onReport: () => void; onTrack: (p?: string) => void }

export default function Home({ items, online, live, pending, onReport, onTrack }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 720;
  const map = useRef<MapView>(null);
  const [sel, setSel] = useState<ComputedOccurrence | null>(null);
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const open = items.filter((o) => isOpenStatus(o.status));
  const cur = sel ? items.find((o) => o.protocol === sel.protocol) ?? sel : null;

  useEffect(() => { AsyncStorage.getItem('confirmed').then((v) => v && setConfirmed(JSON.parse(v))).catch(() => undefined); }, []);

  const pick = (o: ComputedOccurrence) => { setSel(o); map.current?.animateToRegion({ latitude: o.lat, longitude: o.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 400); };
  const confirm = async (o: ComputedOccurrence) => {
    try {
      await confirmOccurrence(o.protocol);
      const next = [...confirmed, o.protocol]; setConfirmed(next); await AsyncStorage.setItem('confirmed', JSON.stringify(next)); setMsg('Obrigado! +5 pts de prioridade.');
    } catch { setMsg('Sem ligação. Tente novamente quando estiver online.'); }
    setTimeout(() => setMsg(''), 3000);
  };

  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: C.sal }}>
      {wide && (
        <View style={{ width: 340, backgroundColor: '#fff', paddingTop: insets.top + 56 }}>
          <Text style={s.h}>Ocorrências abertas ({open.length})</Text>
          <FlatList data={open} keyExtractor={(o) => o.protocol} renderItem={({ item: o }) => (
            <Pressable onPress={() => pick(o)} style={s.row}><Score o={o} size={38} /><View style={{ flex: 1 }}><Text style={s.rt} numberOfLines={1}>{CATEGORY_META[o.category].label}</Text><Text style={s.rs} numberOfLines={1}>{o.neighborhood} · {o.protocol}</Text></View></Pressable>)} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <MapView ref={map} style={StyleSheet.absoluteFill} initialRegion={{ latitude: BEIRA_CENTER.lat, longitude: BEIRA_CENTER.lng, latitudeDelta: 0.12, longitudeDelta: 0.12 }} onPress={() => setSel(null)}>
          {items.map((o) => <Marker key={o.protocol} coordinate={{ latitude: o.lat, longitude: o.lng }} pinColor={isOpenStatus(o.status) ? o.priority.color : '#8A9BA3'} onPress={() => pick(o)} tracksViewChanges={false} />)}
        </MapView>

        <View style={[s.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <View style={s.bar}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{APP_NAME}</Text>
              <Text style={[s.sub, { color: online ? C.mangal : C.warn }]}>{!online ? 'Sem internet · modo offline' : live ? 'Em direto' : 'A ligar…'}{pending ? ` · ${pending} por enviar` : ''}</Text>
            </View>
            <Pressable onPress={() => onTrack()} style={s.trackBtn} accessibilityRole="button"><Text style={s.trackT}>Protocolo</Text></Pressable>
          </View>
        </View>

        {msg ? <View style={s.toast}><Text style={{ color: '#fff', fontWeight: '700' }}>{msg}</Text></View> : null}

        {cur ? (
          <View style={[s.sheet, { bottom: insets.bottom + 12 }, wide && { alignSelf: 'flex-end', width: 380, right: 12, left: undefined }]}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Score o={cur} />
              <View style={{ flex: 1, gap: 4 }}><Text style={s.rt}>{CATEGORY_META[cur.category].label}</Text><Text style={s.rs}>{cur.protocol} · {cur.neighborhood}</Text><StatusPill status={cur.status} /></View>
            </View>
            <Text numberOfLines={2} style={{ color: C.ink }}>{cur.description}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {isOpenStatus(cur.status) && <View style={{ flex: 1 }}><Btn title={confirmed.includes(cur.protocol) ? 'Confirmado ✓' : 'Eu também vejo aqui — +5 pts'} disabled={confirmed.includes(cur.protocol)} onPress={() => confirm(cur)} /></View>}
              <Btn title="Histórico" kind="ghost" onPress={() => onTrack(cur.protocol)} />
            </View>
          </View>
        ) : (
          <Pressable onPress={onReport} accessibilityRole="button" accessibilityLabel="Reportar Ocorrência" style={[s.fab, { bottom: insets.bottom + 18 }]}><Text style={s.fabT}>＋  Reportar Ocorrência</Text></Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  h: { fontWeight: '800', fontSize: 16, padding: 14, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderColor: C.linha },
  rt: { fontWeight: '800', color: C.ink, fontSize: 15 }, rs: { color: '#4b6670', fontSize: 12 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, padding: 12, gap: 10, elevation: 4, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  title: { fontWeight: '800', fontSize: 17, color: C.ink }, sub: { fontSize: 12, fontWeight: '600' },
  trackBtn: { backgroundColor: C.ink, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 }, trackT: { color: '#fff', fontWeight: '700' },
  toast: { position: 'absolute', top: 120, alignSelf: 'center', backgroundColor: C.mangal, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 8 },
  fab: { position: 'absolute', right: 16, backgroundColor: C.mangal, borderRadius: 99, paddingHorizontal: 22, paddingVertical: 16, elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  fabT: { color: '#fff', fontWeight: '800', fontSize: 16 },
  sheet: { position: 'absolute', left: 12, right: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, gap: 10, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10 }
});
