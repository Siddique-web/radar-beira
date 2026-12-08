import L from 'leaflet';
import 'leaflet.heat';
import { useEffect } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { BEIRA_CENTER, CATEGORY_META, isOpenStatus, type ComputedOccurrence } from '@beira/shared';

type Pt = { lat: number; lng: number };
interface Props {
  items: ComputedOccurrence[]; onSelect?: (o: ComputedOccurrence) => void; heat?: boolean; showClosed?: boolean;
  pick?: { value: Pt | null; onChange: (p: Pt) => void }; focus?: Pt | null; className?: string;
}

function Behaviour({ heat, items, pick, focus }: Pick<Props, 'heat' | 'items' | 'pick' | 'focus'>) {
  const map = useMap();
  useMapEvents({ click: (e) => pick?.onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  useEffect(() => { if (focus) map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), 16), { duration: 0.6 }); }, [focus, map]);
  useEffect(() => {
    if (!heat) return;
    const pts = items.filter((o) => isOpenStatus(o.status)).map((o) => [o.lat, o.lng, o.priority.score / 100] as [number, number, number]);
    const layer = (L as any).heatLayer(pts, { radius: 32, blur: 24, maxZoom: 16, minOpacity: 0.35 }).addTo(map);
    return () => { map.removeLayer(layer); };
  }, [heat, items, map]);
  return null;
}

export default function MapView({ items, onSelect, heat, showClosed = true, pick, focus, className = 'h-full w-full' }: Props) {
  const shown = items.filter((o) => showClosed || isOpenStatus(o.status));
  return (
    <MapContainer center={[BEIRA_CENTER.lat, BEIRA_CENTER.lng]} zoom={13} className={className} scrollWheelZoom>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Behaviour heat={heat} items={items} pick={pick} focus={focus} />
      {!pick && shown.map((o) => {
        const open = isOpenStatus(o.status);
        return (
          <CircleMarker key={o.protocol} center={[o.lat, o.lng]} radius={open ? 8 + o.priority.score / 14 : 6}
            pathOptions={{ color: '#fff', weight: 2, fillColor: open ? o.priority.color : '#8A9BA3', fillOpacity: open ? 0.92 : 0.6 }}
            eventHandlers={{ click: () => onSelect?.(o) }}>
            <Popup><strong>{o.protocol}</strong><br />{CATEGORY_META[o.category].label}<br />Score {o.priority.score} · {o.priority.label}</Popup>
          </CircleMarker>
        );
      })}
      {pick?.value && <CircleMarker center={[pick.value.lat, pick.value.lng]} radius={11} pathOptions={{ color: '#0B2B33', weight: 3, fillColor: '#1D7FA6', fillOpacity: 0.85 }} />}
    </MapContainer>
  );
}
