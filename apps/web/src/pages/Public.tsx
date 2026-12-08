import { ChevronUp, ClipboardList, Map as MapIcon, PlusCircle, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { APP_NAME, APP_TAGLINE, CATEGORY_META, isOpenStatus, type ComputedOccurrence } from '@beira/shared';
import MapView from '../components/MapView';
import { CAT_ICON, ScoreBadge, StatusPill } from '../components/ui';
import { api, timeAgo, type Live } from '../lib';
import ReportForm from './ReportForm';
import Track from './Track';

type Tab = 'mapa' | 'reportar' | 'acompanhar';
const TABS: { id: Tab; label: string; icon: typeof MapIcon }[] = [
  { id: 'mapa', label: 'Mapa', icon: MapIcon }, { id: 'reportar', label: 'Reportar', icon: PlusCircle }, { id: 'acompanhar', label: 'Acompanhar', icon: ClipboardList }
];

export default function Public({ live }: { live: Live }) {
  const [tab, setTab] = useState<Tab>('mapa');
  const [listOpen, setListOpen] = useState(false);
  const [selected, setSelected] = useState<ComputedOccurrence | null>(null);
  const [protocol, setProtocol] = useState('');
  const [confirmed, setConfirmed] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('confirmed') ?? '[]'); } catch { return []; } });
  const sel = selected ? live.items.find((o) => o.protocol === selected.protocol) ?? selected : null;
  const open = live.items.filter((o) => isOpenStatus(o.status));

  useEffect(() => { try { localStorage.setItem('confirmed', JSON.stringify(confirmed)); } catch { /* ignore */ } }, [confirmed]);

  const confirm = async (o: ComputedOccurrence) => {
    try { const updated = await api<ComputedOccurrence>(`/api/occurrences/${o.protocol}/confirm`, { method: 'POST' }); live.merge(updated); setConfirmed((c) => [...c, o.protocol]); } catch { /* o erro é mostrado ao tentar novamente */ }
  };
  const track = (p: string) => { setProtocol(p); setTab('acompanhar'); };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <header className="relative flex shrink-0 items-center gap-3 overflow-hidden bg-gradient-to-r from-ink via-deep to-mare px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white shadow-[inset_0_-3px_0_#7BBDE8]">
        <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-sky/50 blur-2xl" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-extrabold leading-tight tracking-tight">{APP_NAME}</h1>
          <p className="truncate text-xs text-sal">Conselho Municipal da Beira · {APP_TAGLINE}</p>
        </div>
        <span className="hidden items-center gap-1 text-xs sm:flex">{live.online ? <><Wifi className="live-ping h-4 w-4 rounded-full text-sky" />Em direto</> : <><WifiOff className="h-4 w-4 text-amber-300" />Sem ligação</>}</span>
        <nav className="hidden gap-1 lg:flex">
          {TABS.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === t.id ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/10'}`}>{t.label}</button>)}
        </nav>
        <a href="#/admin" className="btn !bg-white/10 !px-3 !py-1.5 text-white hover:!bg-white/20"><ShieldCheck className="h-4 w-4" /><span className="hidden sm:inline">Painel CMB</span></a>
      </header>

      <main className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[minmax(380px,480px)_1fr]">
        <section className={`${tab === 'mapa' ? 'hidden lg:block' : 'block'} min-h-0 overflow-y-auto bg-sal`}>
          {tab === 'reportar' && <ReportForm items={live.items} onTrack={track} onReported={live.merge} />}
          {tab === 'acompanhar' && <Track items={live.items} initial={protocol} />}
          {tab === 'mapa' && <OpenList open={open} onSelect={setSelected} />}
        </section>

        <section className={`${tab === 'mapa' ? 'block' : 'hidden'} relative min-h-0 overflow-hidden lg:block`}>
          <MapView items={live.items} onSelect={(o) => { setSelected(o); setListOpen(false); }} focus={sel} />
          {tab === 'mapa' && !sel && !listOpen && (
            <button onClick={() => setTab('reportar')} className="btn btn-primary absolute bottom-20 right-3 z-[500] !rounded-full !px-4 !py-3 shadow-lg lg:bottom-4 lg:right-4"><PlusCircle className="h-5 w-5" />Reportar</button>
          )}
          {tab === 'mapa' && !listOpen && !sel && (
            <button onClick={() => setListOpen(true)} className="absolute inset-x-3 bottom-3 z-[500] flex items-center justify-between rounded-full bg-deep px-4 py-3 text-sm font-bold text-white shadow-lg lg:hidden" aria-expanded={false}>
              <span>Ocorrências abertas ({open.length})</span><ChevronUp className="h-5 w-5" />
            </button>
          )}
          {tab === 'mapa' && listOpen && (
            <div className="absolute inset-x-0 bottom-0 z-[600] flex max-h-[72%] flex-col rounded-t-3xl bg-sal shadow-2xl lg:hidden">
              <OpenList open={open} onSelect={(o) => { setSelected(o); setListOpen(false); }} onClose={() => setListOpen(false)} />
            </div>
          )}
          {sel && (
            <div className="absolute inset-x-3 bottom-3 z-[500] max-h-[calc(100%-0.75rem)] space-y-3 overflow-y-auto rounded-xl bg-white p-4 shadow-xl lg:left-auto lg:w-96">
              <div className="flex items-start gap-3">
                <ScoreBadge o={sel} />
                <div className="min-w-0 flex-1"><p className="font-bold">{CATEGORY_META[sel.category].label}</p><p className="text-xs text-ink/70">{sel.protocol} · {sel.neighborhood}</p><div className="mt-1"><StatusPill status={sel.status} /></div></div>
                <button onClick={() => setSelected(null)} className="text-sm font-semibold text-ink/60" aria-label="Fechar">✕</button>
              </div>
              <p className="line-clamp-2 text-sm">{sel.description}</p>
              <div className="flex gap-2">
                {isOpenStatus(sel.status) && <button className="btn btn-primary flex-1 !px-2 text-xs sm:text-sm" disabled={confirmed.includes(sel.protocol)} onClick={() => confirm(sel)}>{confirmed.includes(sel.protocol) ? 'Confirmado ✓' : 'Eu também vejo aqui — +5 pts'}</button>}
                <button className="btn btn-ghost !px-3" onClick={() => track(sel.protocol)}>Histórico</button>
              </div>
            </div>
          )}
        </section>
      </main>

      <nav className="grid shrink-0 grid-cols-3 border-t border-linha bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navegação principal">
        {TABS.map((t) => { const Icon = t.icon; return (
          <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id} className={`flex flex-col items-center gap-0.5 py-2 text-xs font-semibold ${tab === t.id ? 'text-deep' : 'text-mare'}`}><span className={`rounded-full px-3 py-0.5 ${tab === t.id ? 'bg-sky/40' : ''}`}><Icon className="h-5 w-5" /></span>{t.label}</button>); })}
      </nav>
    </div>
  );
}

function OpenList({ open, onSelect, onClose }: { open: ComputedOccurrence[]; onSelect: (o: ComputedOccurrence) => void; onClose?: () => void }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-linha bg-sal/95 p-3 backdrop-blur-sm">
        <div>
          <h2 className="font-display text-base font-extrabold text-deep">Ocorrências abertas ({open.length})</h2>
          <p className="text-xs text-mare">Os pontos sobem quando um cidadão reporta o mesmo local.</p>
        </div>
        {onClose && <button type="button" onClick={onClose} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-deep">Fechar</button>}
      </div>
      {open.length === 0 && <p className="p-4 text-sm text-mare">Ainda não há ocorrências abertas.</p>}
      <div className="divide-y divide-linha">
        {open.slice(0, 40).map((o) => { const Icon = CAT_ICON[o.category]; return (
          <button key={o.protocol} onClick={() => onSelect(o)} className="flex w-full items-center gap-2.5 p-3 text-left hover:bg-white">
            <ScoreBadge o={o} size={40} /><Icon className="h-5 w-5 shrink-0 text-deep" />
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{CATEGORY_META[o.category].label}</span><span className="block truncate text-xs text-mare">{o.neighborhood} · {timeAgo(o.createdAt)}</span></span>
            <span className="shrink-0"><StatusPill status={o.status} /></span>
          </button>); })}
      </div>
    </div>
  );
}
