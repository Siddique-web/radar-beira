import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORY_META, type ComputedOccurrence } from '@beira/shared';
import BeforeAfter from '../components/BeforeAfter';
import { Breakdown, ScoreBadge, StatusPill } from '../components/ui';
import { api, fmtDate, mediaUrl } from '../lib';

export default function Track({ items, initial }: { items: ComputedOccurrence[]; initial: string }) {
  const [input, setInput] = useState(initial);
  const [protocol, setProtocol] = useState(initial);
  const [fetched, setFetched] = useState<ComputedOccurrence | null>(null);
  const [error, setError] = useState('');

  const search = async (p: string) => {
    setError(''); setFetched(null);
    if (!p.trim()) return;
    try { const o = await api<ComputedOccurrence>(`/api/occurrences/${encodeURIComponent(p.trim().toUpperCase())}`); setFetched(o); setProtocol(o.protocol); }
    catch (e) { setError((e as Error).message); }
  };
  useEffect(() => { if (initial) { setInput(initial); void search(initial); } }, [initial]);

  const o = items.find((x) => x.protocol === protocol) ?? fetched; // atualiza em tempo real via Socket.IO

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <form onSubmit={(e) => { e.preventDefault(); void search(input); }} className="flex gap-2">
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="BEI-2026-0001" aria-label="Número de protocolo" />
        <button className="btn btn-primary" aria-label="Consultar"><Search className="h-4 w-4" /><span className="hidden sm:inline">Consultar</span></button>
      </form>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!o && !error && <p className="text-sm text-ink/70">Introduza o protocolo recebido ao reportar. Exemplo: BEI-2026-0001.</p>}
      {o && (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <ScoreBadge o={o} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold">{o.protocol}</p>
              <p className="text-sm">{CATEGORY_META[o.category].label} · {o.neighborhood}</p>
              <div className="mt-1"><StatusPill status={o.status} /></div>
            </div>
          </div>
          <p className="text-sm">{o.description}</p>
          {o.status === 'RESOLVIDO' && o.resolutionPhotoUrl
            ? <BeforeAfter before={o.photoUrl} after={o.resolutionPhotoUrl} />
            : o.photoUrl && <img src={mediaUrl(o.photoUrl)} alt="Foto da ocorrência" className="max-h-60 w-full rounded-xl object-cover" />}
          <div>
            <h3 className="mb-2 font-bold">Histórico</h3>
            <ol className="space-y-3 border-l-2 border-linha pl-4">
              {[...o.history].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full border-2 border-white bg-mangal" />
                  <StatusPill status={h.status} />
                  <p className="mt-1 text-xs text-ink/70">{fmtDate(h.at)}{h.by ? ` · ${h.by}` : ''}</p>
                  {h.note && <p className="text-sm">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
          <details className="rounded-lg border border-linha bg-white p-3"><summary className="cursor-pointer text-sm font-semibold">Como foi calculada a prioridade</summary><div className="mt-3"><Breakdown o={o} /></div></details>
        </div>
      )}
    </div>
  );
}
