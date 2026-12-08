import { Camera, CheckCircle2, LocateFixed } from 'lucide-react';
import { useState } from 'react';
import {
  BEIRA_CENTER, CATEGORIES, CATEGORY_META, CONFIRM_RADIUS_METERS, NEIGHBORHOODS, RISKS, RISK_META, haversineMeters, isOpenStatus, nearestNeighborhood,
  type Category, type ComputedOccurrence, type Risk
} from '@beira/shared';
import MapView from '../components/MapView';
import { CAT_ICON } from '../components/ui';
import { api } from '../lib';

export type ReportResult = ComputedOccurrence & { reinforced?: boolean; pointsAdded?: number; previousScore?: number };

export default function ReportForm({ items, onTrack, onReported }: { items: ComputedOccurrence[]; onTrack: (p: string) => void; onReported: (o: ReportResult) => void }) {
  const [category, setCategory] = useState<Category>('ENCHANTES_DRENAGEM');
  const [risk, setRisk] = useState<Risk>('ALTO');
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>({ ...BEIRA_CENTER });
  const [neighborhood, setNeighborhood] = useState(nearestNeighborhood(BEIRA_CENTER.lat, BEIRA_CENTER.lng));
  const [description, setDescription] = useState('');
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<ReportResult | null>(null);

  const place = (p: { lat: number; lng: number }) => { setPos(p); setNeighborhood(nearestNeighborhood(p.lat, p.lng)); };
  const locate = () => navigator.geolocation?.getCurrentPosition((g) => place({ lat: g.coords.latitude, lng: g.coords.longitude }), () => setError('Não foi possível obter a sua localização. Toque no mapa para marcar o local.'));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (!pos) return setError('Marque o local da ocorrência no mapa.');
    const fd = new FormData();
    fd.set('category', category); fd.set('risk', risk); fd.set('lat', String(pos.lat)); fd.set('lng', String(pos.lng));
    fd.set('neighborhood', neighborhood); fd.set('description', description); if (name) fd.set('reporterName', name); if (photo) fd.set('photo', photo);
    setBusy(true);
    try { const o = await api<ReportResult>('/api/occurrences', { method: 'POST', body: fd }); onReported(o); setDone(o); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  if (done) return (
    <div className="space-y-4 p-6 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-mangal" />
      <h2 className="font-display text-xl font-extrabold text-deep">{done.reinforced ? 'Prioridade reforçada' : 'Ocorrência registada'}</h2>
      {done.reinforced ? (
        <p className="text-sm">Este local já tinha uma ocorrência aberta. Os pontos passaram de <strong>{done.previousScore}</strong> para <strong>{done.priority.score}</strong>{done.pointsAdded ? ` (+${done.pointsAdded})` : ''}.</p>
      ) : (
        <p className="text-sm">Novo ponto no mapa. O seu número de protocolo é</p>
      )}
      <p className="select-all rounded-lg bg-sky/40 py-3 text-2xl font-bold tracking-wide text-deep">{done.protocol}</p>
      <p className="text-sm">{done.reinforced ? 'A pontuação no mapa já foi actualizada.' : 'Guarde este número para acompanhar o estado em tempo real.'}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <button className="btn btn-primary" onClick={() => onTrack(done.protocol)}>Acompanhar ocorrência</button>
        <button className="btn btn-ghost" onClick={() => { setDone(null); setDescription(''); setPhoto(null); }}>Registar outra</button>
      </div>
    </div>
  );

  const nearby = pos ? items.filter((o) => o.category === category && isOpenStatus(o.status) && haversineMeters(o, pos) <= CONFIRM_RADIUS_METERS).length : 0;

  return (
    <form onSubmit={submit} className="space-y-5 p-4 sm:p-6">
      <div>
        <span className="label font-display text-base font-extrabold text-deep">Que problema encontrou?</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CATEGORIES.map((c) => { const Icon = CAT_ICON[c]; const on = c === category; return (
            <button type="button" key={c} onClick={() => setCategory(c)} aria-pressed={on}
              className={`flex items-start gap-3 rounded-2xl border p-3 text-left text-sm shadow-sm transition-colors ${on ? 'border-deep bg-sky/55 ring-2 ring-deep' : 'border-white bg-white hover:border-sky'}`}>
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${on ? 'text-deep' : 'text-mare'}`} />
              <span><span className="block font-semibold text-ink">{CATEGORY_META[c].label}</span><span className="text-xs text-mare">{CATEGORY_META[c].hint}</span></span>
            </button>); })}
        </div>
      </div>
      <div>
        <span className="label font-display font-extrabold text-deep">Nível de risco</span>
        <div className="grid grid-cols-3 gap-2">
          {RISKS.map((r) => (
            <button type="button" key={r} onClick={() => setRisk(r)} aria-pressed={r === risk}
              className={`rounded-full border px-2 py-2.5 text-sm font-bold ${r === risk ? 'border-deep bg-deep text-white shadow-md' : 'border-white bg-white text-mare'}`}>{RISK_META[r].label}</button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="label mb-0">Local (toque no mapa para ajustar o pino)</span>
          <button type="button" className="btn btn-ghost !px-3 !py-1.5" onClick={locate}><LocateFixed className="h-4 w-4" />A minha posição</button>
        </div>
        <div className="h-60 overflow-hidden rounded-lg border border-linha"><MapView items={[]} pick={{ value: pos, onChange: place }} focus={pos} /></div>
        {nearby > 0 && <p className="mt-2 rounded-lg bg-sky/40 p-2 text-xs text-deep">Já há {nearby} ocorrência(s) aberta(s) desta categoria a menos de 50 m. O seu reporte soma pontos a essa ocorrência, na hora.</p>}
        <label className="label mt-3" htmlFor="nb">Bairro</label>
        <select id="nb" className="input" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)}>
          {NEIGHBORHOODS.map((n) => <option key={n.name}>{n.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="desc">Descrição</label>
        <textarea id="desc" required minLength={5} rows={3} className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descreva o que vê e a referência do local." />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <span className="label">Foto (opcional)</span>
          <label className="btn btn-ghost relative w-full cursor-pointer overflow-hidden"><Camera className="h-4 w-4" />{photo ? photo.name.slice(0, 22) : 'Tirar ou escolher foto'}
            <input type="file" accept="image/*" capture="environment" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></label>
        </div>
        <div>
          <label className="label" htmlFor="rn">O seu nome (opcional)</label>
          <input id="rn" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'A enviar…' : 'Reportar ocorrência'}</button>
    </form>
  );
}
