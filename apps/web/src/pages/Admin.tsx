import { BarChart3, Flame, LayoutDashboard, List, LogOut, Map as MapIcon, Radio, Search, Truck, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  APP_NAME, CATEGORIES, CATEGORY_META, LEVEL_META, NEIGHBORHOODS, STATUSES, STATUS_META, TEAMS, isOpenStatus, summarize,
  type ComputedOccurrence, type PriorityLevel, type Status
} from '@beira/shared';
import MapView from '../components/MapView';
import { Breakdown, CAT_ICON, ScoreBadge, StatusPill } from '../components/ui';
import { TOKEN_KEY, api, fmtDate, mediaUrl, timeAgo, type Live } from '../lib';

const PIPE: Status[] = ['RECEBIDO', 'EM_ANALISE', 'ATRIBUIDO', 'EM_EXECUCAO'];
const LEVELS: { id: PriorityLevel | ''; label: string }[] = [{ id: '', label: 'Todas as urgências' }, { id: 'CRITICA', label: 'Crítica' }, { id: 'ALTA', label: 'Alta' }, { id: 'MEDIA', label: 'Média' }, { id: 'BAIXA', label: 'Baixa' }];
const field = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/35 focus:border-sky [&>option]:bg-deep [&>option]:text-white';

function Login({ onOk }: { onOk: (t: string) => void }) {
  const [email, setEmail] = useState('siddiquerego08@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    try { const r = await api<{ token: string }>('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); localStorage.setItem(TOKEN_KEY, r.token); onOk(r.token); }
    catch (err) { setError((err as Error).message); }
  };
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto bg-ink p-4 text-white">
      <form onSubmit={go} className="w-full max-w-sm space-y-4 rounded-3xl border border-white/10 bg-deep p-6 shadow-2xl">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-sky">Conselho Municipal da Beira</p><h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight">{APP_NAME}</h1><p className="mt-1 text-sm text-white/60">Painel de operações: mapa, heatmap e prioridade em tempo real.</p></div>
        <div><label className="mb-1 block text-sm font-semibold" htmlFor="e">Email</label><input id="e" type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><label className="mb-1 block text-sm font-semibold" htmlFor="p">Palavra-passe</label><input id="p" type="password" className={field} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></div>
        {error && <p role="alert" className="rounded-xl bg-red-500/15 p-2 text-sm text-red-200">{error}</p>}
        <button className="btn btn-primary w-full">Entrar no painel</button>
        <a href="#/" className="block text-center text-sm font-semibold text-sky">Voltar ao portal público</a>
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
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Despachar ocorrência">
      <form onSubmit={save} className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl border border-white/10 bg-deep p-5 text-white sm:rounded-3xl">
        <div className="flex items-start justify-between gap-2">
          <div><h2 className="text-lg font-bold">Despachar {o.protocol}</h2><p className="text-sm text-white/60">{CATEGORY_META[o.category].label} · {o.neighborhood}</p></div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-lg p-1 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <div><span className="mb-1 block text-sm font-semibold">Novo estado</span>
          <div className="grid grid-cols-2 gap-2">
            {STATUSES.map((s) => <button type="button" key={s} onClick={() => setStatus(s)} aria-pressed={s === status} className="rounded-xl border px-2 py-2 text-sm font-semibold" style={{ borderColor: s === status ? STATUS_META[s].color : 'rgba(255,255,255,.12)', background: s === status ? STATUS_META[s].color : 'transparent' }}>{STATUS_META[s].label}</button>)}
          </div></div>
        <div><label className="mb-1 block text-sm font-semibold" htmlFor="t">Equipa responsável</label><select id="t" className={field} value={team} onChange={(e) => setTeam(e.target.value)}><option value="">— Sem atribuição —</option>{TEAMS.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label className="mb-1 block text-sm font-semibold" htmlFor="n">Nota para o histórico</label><textarea id="n" rows={2} className={field} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <div><label className="mb-1 block text-sm font-semibold" htmlFor="f">Foto de resolução {status === 'RESOLVIDO' ? '(recomendada)' : '(opcional)'}</label><input id="f" type="file" accept="image/*" className={field} onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></div>
        {error && <p role="alert" className="rounded-xl bg-red-500/15 p-2 text-sm text-red-200">{error}</p>}
        <div className="flex gap-2"><button type="button" className="btn flex-1 border border-white/15 bg-transparent text-white" onClick={onClose}>Cancelar</button><button className="btn btn-primary flex-1" disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button></div>
      </form>
    </div>
  );
}

function Donut({ parts }: { parts: { value: number; color: string; label: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  let acc = 0;
  const gradient = total === 0 ? '#1f2937 0 100%' : parts.map((p) => { const a = acc / total * 100; acc += p.value; return `${p.color} ${a}% ${acc / total * 100}%`; }).join(', ');
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-32 w-32 shrink-0 rounded-full" style={{ background: `conic-gradient(${gradient})` }}>
        <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-deep"><span className="text-xl font-bold">{total}</span><span className="text-[10px] text-white/50">abertas</span></div>
      </div>
      <ul className="space-y-1.5 text-xs">{parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.label}<span className="ml-auto pl-3 font-semibold">{p.value}</span></li>)}</ul>
    </div>
  );
}

type View = 'geral' | 'fila' | 'mapa' | 'bairros';
const NAV: { id: View; label: string; icon: typeof MapIcon }[] = [
  { id: 'geral', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'fila', label: 'Fila', icon: List },
  { id: 'mapa', label: 'Mapa', icon: MapIcon },
  { id: 'bairros', label: 'Bairros', icon: BarChart3 }
];

export default function Admin({ live }: { live: Live }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? '');
  const [view, setView] = useState<View>('geral');
  const [cat, setCat] = useState(''); const [st, setSt] = useState('ABERTAS'); const [nb, setNb] = useState(''); const [lv, setLv] = useState('');
  const [q, setQ] = useState('');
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
  const rows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return live.items.filter((o) => {
      const text = `${o.protocol} ${o.description} ${o.neighborhood} ${CATEGORY_META[o.category].label}`.toLowerCase();
      return (!query || text.includes(query)) && (!cat || o.category === cat) && (!nb || o.neighborhood === nb) && (!lv || o.priority.level === lv) &&
        (st === 'TODOS' || (st === 'ABERTAS' ? isOpenStatus(o.status) : o.status === st));
    }).sort((a, b) => b.priority.score - a.priority.score);
  }, [live.items, cat, st, nb, lv, q]);
  const openItems = useMemo(() => live.items.filter((o) => isOpenStatus(o.status)), [live.items]);
  const byStatus = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, live.items.filter((o) => o.status === s).length])) as Record<Status, number>, [live.items]);
  const levels = (['CRITICA', 'ALTA', 'MEDIA', 'BAIXA'] as PriorityLevel[]).map((id) => ({ id, ...LEVEL_META[id], value: openItems.filter((o) => o.priority.level === id).length }));
  const catMax = Math.max(1, ...CATEGORIES.map((c) => stats.byCategory[c].open));
  const hotNb = [...NEIGHBORHOODS].map((n) => ({ name: n.name, open: stats.byNeighborhood[n.name]?.open ?? 0 })).sort((a, b) => b.open - a.open).slice(0, 6);
  const nbMax = Math.max(1, ...hotNb.map((n) => n.open));
  const today = new Date().toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'short' });

  if (!token) return <Login onOk={setToken} />;

  const jumpStatus = (s: Status | 'ABERTAS') => { setSt(s); setView('fila'); };

  return (
    <div className="flex h-full min-h-0 bg-ink text-white">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-white/10 bg-deep lg:flex">
        <div className="px-5 py-5"><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky">CMB</p><h1 className="font-display text-xl font-extrabold tracking-tight">{APP_NAME}</h1></div>
        <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Secções do painel">
          {NAV.map((item) => { const Icon = item.icon; const on = view === item.id; return (
            <button key={item.id} onClick={() => setView(item.id)} aria-current={on} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${on ? 'bg-white text-ink' : 'text-white/70 hover:bg-white/5'}`}><Icon className="h-4 w-4" />{item.label}</button>
          ); })}
        </nav>
        <div className="space-y-1 border-t border-white/10 p-3">
          <a href="#/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/5">Portal público</a>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white/70 hover:bg-white/5"><LogOut className="h-4 w-4" />Terminar sessão</button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar protocolo, bairro ou descrição" className={`${field} pl-9`} aria-label="Procurar ocorrências" />
          </label>
          <p className="hidden items-center gap-1.5 text-xs text-white/60 sm:flex"><Radio className={`h-3.5 w-3.5 ${live.online ? 'live-ping rounded-full text-sky' : 'text-amber-300'}`} />{live.online ? 'Em direto' : 'A ligar…'}</p>
          <p className="hidden text-xs capitalize text-white/50 md:block">{today}</p>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-white/10 px-3 py-2 lg:hidden" aria-label="Secções do painel">
          {NAV.map((item) => <button key={item.id} onClick={() => setView(item.id)} aria-current={view === item.id} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${view === item.id ? 'bg-white text-ink' : 'bg-white/5 text-white/70'}`}>{item.label}</button>)}
          <a href="#/" className="shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70">Portal</a>
          <button onClick={logout} className="shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70">Sair</button>
        </nav>
        {toast && <div role="status" className="pointer-events-none absolute left-1/2 top-16 z-[3000] -translate-x-1/2 rounded-full bg-sky px-4 py-2 text-sm font-semibold text-ink shadow-lg">{toast}</div>}

        <main className={`min-h-0 flex-1 ${view === 'mapa' ? 'p-4' : 'overflow-y-auto p-4'}`}>
          {view === 'geral' && (
            <div className="space-y-4">
              <div><h2 className="font-display text-3xl font-extrabold tracking-tight">O que está a acontecer na Beira</h2><p className="text-sm text-white/50">Prioridade, mapa de calor e fila de despacho num só ecrã.</p></div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <button onClick={() => jumpStatus('ABERTAS')} className="rounded-2xl bg-sal p-4 text-left text-ink shadow-lg shadow-sky/20"><p className="text-xs font-semibold text-black/50">Abertas</p><p className="mt-2 text-3xl font-bold">{stats.open}</p><p className="mt-1 text-xs text-black/50">por resolver agora · {stats.total} no total</p></button>
                <button onClick={() => { setLv('CRITICA'); setView('fila'); }} className="rounded-2xl border border-white/10 bg-deep p-4 text-left"><p className="text-xs font-semibold text-white/50">Críticas</p><p className="mt-2 text-3xl font-bold text-red-400">{stats.critical}</p><p className="mt-1 text-xs text-white/40">prioridade 80–100</p></button>
                <button onClick={() => jumpStatus('EM_EXECUCAO')} className="rounded-2xl border border-white/10 bg-deep p-4 text-left"><p className="text-xs font-semibold text-white/50">Em execução</p><p className="mt-2 text-3xl font-bold text-amber-300">{stats.inExecution}</p><p className="mt-1 text-xs text-white/40">equipas no terreno</p></button>
                <div className="rounded-2xl border border-white/10 bg-deep p-4"><p className="text-xs font-semibold text-white/50">Resolvidas</p><p className="mt-2 text-3xl font-bold text-emerald-300">{stats.resolved}</p><p className="mt-1 text-xs text-white/40">tempo médio {stats.avgResolutionHours} h</p></div>
              </div>

              <div className="grid gap-3 xl:grid-cols-3">
                <section className="rounded-2xl border border-white/10 bg-deep p-4">
                  <h3 className="font-semibold">Em aberto por categoria</h3>
                  <div className="mt-4 flex h-40 items-end gap-3">{CATEGORIES.map((c) => { const v = stats.byCategory[c].open; return (
                    <button key={c} onClick={() => { setCat(c); setView('fila'); }} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2" title={CATEGORY_META[c].label}>
                      <span className="text-center text-xs font-bold">{v}</span>
                      <span className="rounded-t-lg bg-gradient-to-t from-deep to-sky" style={{ height: `${Math.max(8, (v / catMax) * 100)}%` }} />
                      <span className="truncate text-center text-[10px] text-white/50">{CATEGORY_META[c].label.split(' ')[0]}</span>
                    </button>); })}</div>
                </section>
                <section className="rounded-2xl border border-white/10 bg-deep p-4">
                  <h3 className="mb-4 font-semibold">Urgência das abertas</h3>
                  <Donut parts={levels.map((l) => ({ value: l.value, color: l.color, label: l.label }))} />
                </section>
                <section className="relative h-72 overflow-hidden rounded-2xl border border-white/10 xl:h-full xl:min-h-72">
                  <MapView items={openItems} heat onSelect={setDispatch} />
                  <p className="pointer-events-none absolute left-3 top-3 z-[500] rounded-full bg-black/60 px-3 py-1 text-xs font-semibold">Atividade na cidade</p>
                </section>
              </div>

              <div className="grid gap-3 lg:grid-cols-[1.4fr_.8fr]">
                <section className="rounded-2xl border border-white/10 bg-deep p-4">
                  <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Fila por prioridade</h3><button onClick={() => setView('fila')} className="text-xs font-semibold text-sky">Ver tudo</button></div>
                  <Queue rows={rows.slice(0, 6)} expanded={expanded} setExpanded={setExpanded} onDispatch={setDispatch} />
                </section>
                <section className="rounded-2xl border border-white/10 bg-deep p-4">
                  <h3 className="font-semibold">Bairros com mais casos abertos</h3>
                  <ul className="mt-4 space-y-3">{hotNb.map((n) => (
                    <li key={n.name}><button onClick={() => { setNb(n.name); setView('bairros'); }} className="w-full text-left"><span className="flex justify-between text-xs"><span>{n.name}</span><span className="font-semibold">{n.open}</span></span><span className="mt-1 block h-2 rounded-full bg-white/10"><span className="block h-2 rounded-full bg-sky" style={{ width: `${(n.open / nbMax) * 100}%` }} /></span></button></li>
                  ))}</ul>
                </section>
              </div>
            </div>
          )}

          {view === 'fila' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
                {PIPE.map((s) => <button key={s} onClick={() => setSt(st === s ? 'ABERTAS' : s)} aria-pressed={st === s} className={`rounded-2xl p-3 text-left text-white ${st === s ? 'ring-2 ring-white' : ''}`} style={{ background: STATUS_META[s].color }}><p className="text-xs font-semibold text-white/80">{STATUS_META[s].label}</p><p className="text-2xl font-bold">{byStatus[s]}</p></button>)}
              </div>
              <div className="grid gap-2 md:grid-cols-4">
                <select aria-label="Categoria" className={field} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].label}</option>)}</select>
                <select aria-label="Estado" className={field} value={st} onChange={(e) => setSt(e.target.value)}><option value="ABERTAS">Em aberto</option><option value="TODOS">Todos os estados</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}</select>
                <select aria-label="Bairro" className={field} value={nb} onChange={(e) => setNb(e.target.value)}><option value="">Todos os bairros</option>{NEIGHBORHOODS.map((n) => <option key={n.name}>{n.name}</option>)}</select>
                <select aria-label="Urgência" className={field} value={lv} onChange={(e) => setLv(e.target.value)}>{LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
              </div>
              <section className="rounded-2xl border border-white/10 bg-deep p-3"><Queue rows={rows} expanded={expanded} setExpanded={setExpanded} onDispatch={setDispatch} /></section>
            </div>
          )}

          {view === 'mapa' && (
            <div className="relative h-full min-h-[70dvh] overflow-hidden rounded-2xl border border-white/10">
              <MapView items={rows} heat={heat} onSelect={setDispatch} />
              <button onClick={() => setHeat(!heat)} className={`btn absolute right-3 top-3 z-[500] shadow ${heat ? 'btn-primary' : 'border border-white/20 bg-deep text-white'}`}><Flame className="h-4 w-4" />{heat ? 'Calor ligado' : 'Calor desligado'}</button>
            </div>
          )}

          {view === 'bairros' && (
            <section className="overflow-x-auto rounded-2xl border border-white/10 bg-deep p-4">
              <h2 className="mb-3 font-semibold">Abertas por bairro e categoria</h2>
              <table className="w-full min-w-[720px] text-sm">
                <thead><tr className="border-b border-white/10 text-left text-xs text-white/50"><th className="p-2">Bairro</th>{CATEGORIES.map((c) => <th key={c} className="p-2 text-center">{CATEGORY_META[c].label}</th>)}<th className="p-2 text-center">Abertas</th><th className="p-2 text-center">Críticas</th></tr></thead>
                <tbody>{NEIGHBORHOODS.map((n) => <tr key={n.name} className="border-b border-white/5"><td className="p-2 font-semibold">{n.name}</td>{CATEGORIES.map((c) => { const v = stats.matrix[n.name]?.[c] ?? 0; return <td key={c} className="p-2 text-center" style={{ background: v ? `rgba(123,189,232,${Math.min(0.18 * v, 0.7)})` : undefined }}>{v || '·'}</td>; })}<td className="p-2 text-center font-bold">{stats.byNeighborhood[n.name]?.open ?? 0}</td><td className="p-2 text-center font-bold text-red-300">{stats.byNeighborhood[n.name]?.critical ?? 0}</td></tr>)}</tbody>
              </table>
            </section>
          )}
        </main>
      </div>
      {dispatch && <Dispatch o={dispatch} token={token} onClose={() => setDispatch(null)} onAuthError={logout} />}
    </div>
  );
}

function Queue({ rows, expanded, setExpanded, onDispatch }: { rows: ComputedOccurrence[]; expanded: string | null; setExpanded: (v: string | null) => void; onDispatch: (o: ComputedOccurrence) => void }) {
  if (rows.length === 0) return <p className="p-6 text-center text-sm text-white/50">Nenhuma ocorrência com estes filtros.</p>;
  return (
    <div className="divide-y divide-white/10">
      {rows.map((o) => { const Icon = CAT_ICON[o.category]; const ex = expanded === o.protocol; return (
        <div key={o.protocol} className="py-3">
          <div className="flex flex-wrap items-center gap-3 md:flex-nowrap">
            <ScoreBadge o={o} />
            <div className="min-w-0 flex-1 basis-40"><p className="flex items-center gap-1.5 font-semibold"><Icon className="h-4 w-4 text-sky" />{CATEGORY_META[o.category].label}</p><p className="truncate text-xs text-white/50">{o.protocol} · {o.neighborhood} · {timeAgo(o.createdAt)}</p></div>
            <p className="hidden min-w-0 flex-[1.3] truncate text-sm text-white/70 lg:block">{o.description}</p>
            <StatusPill status={o.status} />
            <button className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold" onClick={() => setExpanded(ex ? null : o.protocol)} aria-expanded={ex}>Cálculo</button>
            <button className="btn btn-primary !px-3 !py-1.5" onClick={() => onDispatch(o)}><Truck className="h-4 w-4" />Despachar</button>
          </div>
          {ex && (
            <div className="mt-3 grid gap-4 rounded-xl bg-black/30 p-3 text-white/80 md:grid-cols-[1fr_220px]">
              <div className="space-y-3"><p className="text-sm">{o.description}</p>{o.assignee && <p className="text-xs">Equipa: <strong>{o.assignee}</strong></p>}<p className="text-xs text-white/40">Registada {fmtDate(o.createdAt)}</p><Breakdown o={o} /></div>
              {o.photoUrl && <img src={mediaUrl(o.photoUrl)} alt="Foto da ocorrência" className="h-36 w-full rounded-lg object-cover md:h-full" />}
            </div>
          )}
        </div>); })}
    </div>
  );
}
