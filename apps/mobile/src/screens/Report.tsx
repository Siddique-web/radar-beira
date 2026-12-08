import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import MapView, { Marker, type MapPressEvent } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BEIRA_CENTER, CATEGORIES, CATEGORY_META, NEIGHBORHOODS, RISKS, RISK_META, nearestNeighborhood, type Category, type Risk
} from '@beira/shared';
import { NetworkError, submitReport, type PendingReport } from '../api';
import { Btn, Chip } from '../components/Bits';
import { enqueueReport } from '../offline';
import { C } from '../theme';

interface Props { online: boolean; onClose: () => void; onDone: (protocol: string) => void; onQueued: () => void }

export default function Report({ online, onClose, onDone, onQueued }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 720;
  const [category, setCategory] = useState<Category>('ENCHANTES_DRENAGEM');
  const [risk, setRisk] = useState<Risk>('ALTO');
  const [pos, setPos] = useState({ latitude: BEIRA_CENTER.lat, longitude: BEIRA_CENTER.lng });
  const [nb, setNb] = useState(nearestNeighborhood(BEIRA_CENTER.lat, BEIRA_CENTER.lng));
  const [photo, setPhoto] = useState<string | undefined>();
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);

  const move = (c: { latitude: number; longitude: number }) => { setPos(c); setNb(nearestNeighborhood(c.latitude, c.longitude)); };
  const useGps = async () => {
    const p = await Location.requestForegroundPermissionsAsync();
    if (p.status !== 'granted') return Alert.alert('Localização', 'Permita a localização ou toque no mapa para marcar o local.');
    const l = await Location.getCurrentPositionAsync({});
    move({ latitude: l.coords.latitude, longitude: l.coords.longitude });
  };
  const shoot = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permissão', 'Sem permissão para aceder à câmara/galeria.');
    const opts = { mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.6 };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled) setPhoto(r.assets[0].uri);
  };

  const send = async () => {
    if (desc.trim().length < 5) return Alert.alert('Descrição', 'Descreva a ocorrência (mínimo 5 caracteres).');
    const report: PendingReport = { category, risk, lat: pos.latitude, lng: pos.longitude, neighborhood: nb, description: desc.trim(), photoUri: photo };
    setBusy(true);
    try {
      if (!online) throw new NetworkError('offline');
      const o = await submitReport(report);
      onDone(o.protocol);
    } catch (e) {
      if (e instanceof NetworkError) {
        await enqueueReport(report); onQueued();
        Alert.alert('Guardado offline', 'Sem internet. A ocorrência foi guardada e será enviada automaticamente quando a ligação voltar.', [{ text: 'OK', onPress: onClose }]);
      } else Alert.alert('Erro', (e as Error).message);
    } finally { setBusy(false); }
  };

  const mapBox = (
    <View style={{ flex: wide ? 1 : undefined }}>
      <Text style={s.label}>Local — toque no mapa ou arraste o pino</Text>
      <View style={[s.map, wide && { height: 420 }]}>
        <MapView style={StyleSheet.absoluteFill} initialRegion={{ latitude: pos.latitude, longitude: pos.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }} onPress={(e: MapPressEvent) => move(e.nativeEvent.coordinate)}>
          <Marker coordinate={pos} draggable onDragEnd={(e) => move(e.nativeEvent.coordinate)} />
        </MapView>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' }}>
        <View style={{ flex: 1 }}><Btn title="Usar a minha posição" kind="ghost" onPress={useGps} /></View>
      </View>
      <Text style={[s.label, { marginTop: 10 }]}>Bairro: {nb}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {NEIGHBORHOODS.map((n) => <Chip key={n.name} label={n.name} on={n.name === nb} onPress={() => setNb(n.name)} />)}
      </ScrollView>
    </View>
  );

  const form = (
    <View style={{ flex: wide ? 1 : undefined, gap: 6 }}>
      <Text style={s.label}>Categoria</Text>
      <View style={{ gap: 6 }}>{CATEGORIES.map((c) => <Chip key={c} label={CATEGORY_META[c].label} hint={CATEGORY_META[c].hint} on={c === category} onPress={() => setCategory(c)} />)}</View>
      <Text style={[s.label, { marginTop: 10 }]}>Nível de risco</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>{RISKS.map((r) => <View key={r} style={{ flex: 1 }}><Chip label={RISK_META[r].label} on={r === risk} onPress={() => setRisk(r)} /></View>)}</View>
      <Text style={[s.label, { marginTop: 10 }]}>Foto</Text>
      {photo ? <Image source={{ uri: photo }} style={s.photo} accessibilityLabel="Foto escolhida" /> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Btn title="Câmara" kind="ghost" onPress={() => shoot(true)} /></View>
        <View style={{ flex: 1 }}><Btn title="Galeria" kind="ghost" onPress={() => shoot(false)} /></View>
      </View>
      <Text style={[s.label, { marginTop: 10 }]}>Descrição</Text>
      <TextInput value={desc} onChangeText={setDesc} multiline placeholder="Descreva o que vê e a referência do local" style={s.input} textAlignVertical="top" maxLength={1000} />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.sal }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.head, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Voltar"><Text style={s.back}>‹ Voltar</Text></Pressable>
        <Text style={s.title}>Reportar ocorrência</Text>
        <Text style={{ color: online ? '#9BE7CF' : '#FBBF24', fontSize: 12, fontWeight: '700' }}>{online ? 'Online' : 'Offline'}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 24, gap: 14, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'flex-start' : 'stretch' }} keyboardShouldPersistTaps="handled">
        {wide ? <>{form}{mapBox}</> : <>{mapBox}{form}</>}
      </ScrollView>
      <View style={{ padding: 12, paddingBottom: insets.bottom + 12, backgroundColor: '#fff', borderTopWidth: 1, borderColor: C.linha }}>
        <Btn title={busy ? 'A enviar…' : online ? 'Reportar Ocorrência' : 'Guardar para enviar depois'} onPress={send} disabled={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { backgroundColor: C.ink, paddingHorizontal: 14, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { color: '#fff', fontSize: 16, fontWeight: '700' }, title: { color: '#fff', fontWeight: '800', fontSize: 17, flex: 1 },
  label: { fontWeight: '800', color: C.ink, marginBottom: 4 },
  map: { height: 240, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.linha },
  photo: { width: '100%', aspectRatio: 16 / 10, borderRadius: 12, marginBottom: 8 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.linha, borderRadius: 12, padding: 12, minHeight: 96, fontSize: 15, color: C.ink }
});
