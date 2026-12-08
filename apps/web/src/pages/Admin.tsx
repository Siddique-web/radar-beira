import { Flame, LogOut, Map as MapIcon, Radio, Table2, Truck, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  APP_NAME, CATEGORIES, CATEGORY_META, NEIGHBORHOODS, STATUSES, STATUS_META, TEAMS, isOpenStatus, summarize,
  type ComputedOccurrence, type PriorityLevel, type Status
} from '@beira/shared';
import MapView from '../components/MapView';
import { Breakdown, CAT_ICON, ScoreBadge, StatusPill } from '../components/ui';
import { TOKEN_KEY, api, mediaUrl, timeAgo, type Live } from '../lib';

function Login({ onOk }: { onOk: (t: string) => void }) {
  const [email, setEmail] = useState('admin@cmb.gov.mz');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    try { const r = await api<{ token: string }>('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); localStorage.setItem(TOKEN_KEY, r.token); onOk(r.token); }
    catch (err) { setError((err as Error).message); }
  };
  return (
    <div className="flex min-h-dvh items-center justify-center bg-ink p-4">
      <form onSubmit={go} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <div><h1 className="text-xl font-bold">{APP_NAME}</h1><p className="text-sm text-ink/70">Painel do Conselho Municipal da Beira. Mapa, heatmap e priorização em tempo real.</p></div>
        <div><label className="label" htmlFor="e">Email</label><input id="e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><label className="label" htmlFor="p">Palavra-passe</label><input id="p" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button className="btn btn-primary w-full">Entrar</button>
        <a href="#/" className="block text-center text-sm font-semibold text-mare">Voltar ao portal público</a>
      </form>
    </div>
  );
}

function Dispatch({ o, token, onClose, onAuthError }: { o: ComputedOccurrence; token: string; onClose: () => void; onAuthError: () => void }) {
  const [status, setStatus] = useState<Status>(o.status);
  const [team, setTeam] = useState(o.assignee ?? '');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    const fd = new FormData(); fd.set('status', status); fd.set('note', note); fd.set('assignee', team); if (photo) fd.set('resolutionPhoto', photo);
    try { await api(`/api/occurrences/${o.protocol}/status`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: fd }); onClose(); }
    catch (err) { if ((err as { status?: number }).status === 401) onAuthError(); setError((err as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Despachar ocorrência">
      <form onSubmit={save} className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl">
        <div className="flex items-start justify-between gap-2">
          <div><h2 className="text-lg font-bold">Despachar {o.protocol}</h2><p className="text-sm text-ink/70">{CATEGORY_META[o.category].label} · {o.neighborhood}</p></div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded p-1 hover:bg-sal"><X className="h-5 w-5" /></button>
        </div>
        <div><span className="label">Novo estado</span>
          <div className="grid grid-cols-2 gap-2">
            {STATUSES.map((s) => <button type="button" key={s} onClick={() => setStatus(s)} aria-pressed={s === status} className="rounded-lg border-2 px-2 py-2 text-sm font-semibold" style={{ borderColor: s === status ? STATUS_META[s].color : '#D3DEE2', background: s === status ? STATUS_META[s].color : '#fff', color: s === status ? '#fff' : undefined }}>{STATUS_META[s].label}</button>)}
          </div></div>
        <div><label className="label" htmlFor="t">Equipa responsável</label><select id="t" className="input" value={team} onChange={(e) => setTeam(e.target.value)}><option value="">— Sem atribuição —</option>{TEAMS.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label className="label" htmlFor="n">Nota para o histórico</label><textarea id="n" rows={2} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <div><label className="label" htmlFor="f">Foto de resolução {status === 'RESOLVIDO' ? '(recomendada)' : '(opcional)'}</label><input id="f" type="file" accept="image/*" className="input" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <div className="flex gap-2"><button type="button" className="btn btn-ghost flex-1" onClick={onClose}>Cancelar</button><button className="btn btn-primary flex-1" disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button></div>
      </form>
    </div>
  );
}

const LEVELS: { id: PriorityLevel | ''; label: string }[] = [{ id: '', label: 'Todas as urgências' }, { id: 'CRITICA', label: 'Crítica' }, { id: 'ALTA', label: 'Alta' }, { id: 'MEDIA', label: 'Média' }, { id: 'BAIXA', label: 'Baixa' }];

export default function Admin({ live }: { live: Live }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? '');
  const [view, setView] = useState<'fila' | 'mapa' | 'resumo'>('fila');
  const [cat, setCat] = useState(''); const [st, setSt] = useState('ABERTAS'); const [nb, setNb] = useState(''); const [lv, setLv] = useState('');
  const [heat, setHeat] = useState(true);
  const [dispatch, setDispatch] = useState<ComputedOccurrence | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const logout = () => { localStorage.removeItem(TOKEN_KEY); setToken(''); };

  useEffect(() => {
    if (!live.event) return;
    const e = live.event;
    setToast(e.type === 'created' ? `Nova ocorrência ${e.protocol}` : e.type === 'confirmed' ? `Nova confirmação em ${e.protocol}` : `${e.protocol} atualizada`);
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [live.event]);

  const stats = useMemo(() => summarize(live.items), [live.items]);
  const rows = useMemo(() => live.items.filter((o) =>
    (!cat || o.category === cat) && (!nb || o.neighborhood === nb) && (!lv || o.priority.level === lv) &&
    (st === 'TODOS' || (st === 'ABERTAS' ? isOpenStatus(o.status) : o.status === st))
  ).sort((a, b) => b.priority.score - a.priority.score), [live.items, cat, st, nb, lv]);

  if (!token) return <Login onOk={setToken} />;

  const kpis: [string, number | string, string][] = [
    ['Abertas', stats.open, '#0B2B33'], ['Críticas', stats.critical, '#D6342C'], ['Em execução', stats.inExecution, '#D97706'],
    ['Resolvidas', stats.resolved, '#15803D'], ['Total', stats.total, '#1D7FA6'], ['Tempo médio de resolução', `${stats.avgResolutionHours} h`, '#0F7A64']
  ];

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-3 bg-ink px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-bold">{APP_NAME} · Painel CMB</h1>
          <p className="flex items-center gap-1 text-xs text-white/70"><Radio className={`h-3.5 w-3.5 ${live.online ? 'text-emerald-300' : 'text-amber-300'}`} />{live.online ? 'Tempo real ativo' : 'A reconectar…'}</p></div>
        <a href="#/" className="btn !bg-white/10 !px-3 !py-1.5 text-white hover:!bg-white/20">Portal</a>
        <button onClick={logout} className="btn !bg-white/10 !px-3 !py-1.5 text-white hover:!bg-white/20" aria-label="Terminar sessão"><LogOut className="h-4 w-4" /></button>
      </header>
      {toast && <div role="status" className="absolute left-1/2 top-16 z-[3000] -translate-x-1/2 rounded-full bg-mangal px-4 py-2 text-sm font-semibold text-white shadow-lg">{toast}</div>}

      <div className="grid grid-cols-2 gap-2 p-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([l, v, c]) => <div key={l} className="rounded-xl bg-white p-3 shadow-sm" style={{ borderTop: `4px solid ${c}` }}><p className="text-2xl font-bold">{v}</p><p className="text-xs text-ink/70">{l}</p></div>)}
      </div>

      <div className="grid grid-cols-2 gap-2 px-3 pb-2 md:grid-cols-5">
        <select aria-label="Categoria" className="input" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].label}</option>)}</select>
        <select aria-label="Estado" className="input" value={st} onChange={(e) => setSt(e.target.value)}><option value="ABERTAS">Em aberto</option><option value="TODOS">Todos os estados</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}</select>
        <select aria-label="Bairro" className="input" value={nb} onChange={(e) => setNb(e.target.value)}><option value="">Todos os bairros</option>{NEIGHBORHOODS.map((n) => <option key={n.name}>{n.name}</option>)}</select>
        <select aria-label="Urgência" className="input" value={lv} onChange={(e) => setLv(e.target.value)}>{LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
        <div className="col-span-2 flex gap-1 md:col-span-1">
          {([['fila', Table2], ['mapa', MapIcon], ['resumo', Truck]] as const).map(([id, Icon]) => <button key={id} onClick={() => setView(id)} aria-pressed={view === id} className={`btn flex-1 !px-2 ${view === id ? 'btn-primary' : 'btn-ghost'}`}><Icon className="h-4 w-4" /><span className="capitalize">{id}</span></button>)}
        </div>
      </div>

      <main className="min-h-0 flex-1 overflow-hidden px-3 pb-3">
        {view === 'fila' && (
          <div className="h-full overflow-y-auto rounded-xl bg-white shadow-sm">
            {rows.length === 0 && <p className="p-6 text-center text-sm text-ink/70">Nenhuma ocorrência com estes filtros.</p>}
            {rows.map((o) => { const Icon = CAT_ICON[o.category]; const ex = expanded === o.protocol; return (
              <div key={o.protocol} className="border-b border-linha p-3">
                <div className="flex flex-wrap items-center gap-3 md:flex-nowrap">
                  <ScoreBadge o={o} />
                  <div className="min-w-0 flex-1 basis-40"><p className="flex items-center gap-1.5 font-semibold"><Icon className="h-4 w-4 text-mangal" />{CATEGORY_META[o.category].label}</p><p className="truncate text-xs text-ink/70">{o.protocol} · {o.neighborhood} · {timeAgo(o.createdAt)}</p></div>
                  <p className="hidden min-w-0 flex-[1.4] truncate text-sm lg:block">{o.description}</p>
                  <StatusPill status={o.status} />
                  <button className="btn btn-ghost !px-3 !py-1.5" onClick={() => setExpanded(ex ? null : o.protocol)} aria-expanded={ex}>Cálculo</button>
                  <button className="btn btn-primary !px-3 !py-1.5" onClick={() => setDispatch(o)}><Truck className="h-4 w-4" />Despachar</button>
                </div>
                {ex && (
                  <div className="mt-3 grid gap-4 rounded-lg bg-sal p-3 md:grid-cols-[1fr_220px]">
                    <div className="space-y-3"><p className="text-sm">{o.description}</p>{o.assignee && <p className="text-xs">Equipa: <strong>{o.assignee}</strong></p>}<Breakdown o={o} /></div>
                    {o.photoUrl && <img src={mediaUrl(o.photoUrl)} alt="Foto da ocorrência" className="h-36 w-full rounded-lg object-cover md:h-full" />}
                  </div>)}
              </div>); })}
          </div>
        )}
        {view === 'mapa' && (
          <div className="relative h-full overflow-hidden rounded-xl shadow-sm">
            <MapView items={rows} heat={heat} onSelect={setDispatch} />
            <button onClick={() => setHeat(!heat)} className={`btn absolute right-3 top-3 z-[500] shadow ${heat ? 'btn-primary' : 'btn-ghost'}`}><Flame className="h-4 w-4" />Mapa de calor</button>
          </div>
        )}
        {view === 'resumo' && (
          <div className="h-full space-y-4 overflow-y-auto rounded-xl bg-white p-4 shadow-sm">
            <h2 className="font-bold">Ocorrências em aberto por bairro e categoria</h2>
            <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-linha text-left"><th className="p-2">Bairro</th>{CATEGORIES.map((c) => <th key={c} className="p-2 text-center text-xs">{CATEGORY_META[c].label}</th>)}<th className="p-2 text-center">Abertas</th><th className="p-2 text-center">Críticas</th></tr></thead>
              <tbody>{NEIGHBORHOODS.map((n) => <tr key={n.name} className="border-b border-linha/60"><td className="p-2 font-semibold">{n.name}</td>{CATEGORIES.map((c) => { const v = stats.matrix[n.name]?.[c] ?? 0; return <td key={c} className="p-2 text-center" style={{ background: v ? `rgba(214,52,44,${Math.min(0.15 * v, 0.6)})` : undefined }}>{v || '·'}</td>; })}<td className="p-2 text-center font-bold">{stats.byNeighborhood[n.name]?.open ?? 0}</td><td className="p-2 text-center font-bold text-red-700">{stats.byNeighborhood[n.name]?.critical ?? 0}</td></tr>)}</tbody>
            </table></div>
          </div>
        )}
      </main>
      {dispatch && <Dispatch o={dispatch} token={token} onClose={() => setDispatch(null)} onAuthError={logout} />}
    </div>
  );
}
