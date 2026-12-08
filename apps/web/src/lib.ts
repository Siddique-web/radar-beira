import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { computeAll, type ComputedOccurrence, type Occurrence } from '@beira/shared';

export const BASE: string = import.meta.env.VITE_API_URL ?? '';
export const TOKEN_KEY = 'beira_admin_token';

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(BASE + path, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error ?? `Erro ${r.status}`), { status: r.status });
  return j as T;
}
export const mediaUrl = (u?: string) => (u ? (u.startsWith('http') ? u : BASE + u) : undefined);

export function timeAgo(iso: string): string {
  const h = (Date.now() - new Date(iso).getTime()) / 3_600_000;
  if (h < 1) return `há ${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `há ${Math.round(h)} h`;
  return `há ${Math.round(h / 24)} dias`;
}
export const fmtDate = (iso: string) => new Date(iso).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' });

export interface LiveEvent { type: 'created' | 'status' | 'confirmed'; protocol: string; status?: string; at: number }

export function useLive() {
  const [items, setItems] = useState<ComputedOccurrence[]>([]);
  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState<LiveEvent | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const d = await api<ComputedOccurrence[]>('/api/occurrences');
        if (!alive) return;
        setItems(d);
        setOnline(true);
      } catch { if (alive) setOnline(false); }
      if (alive) setLoading(false);
    };
    const s = BASE ? io(BASE, { timeout: 5000 }) : io({ timeout: 5000 });
    s.on('connect', () => { setOnline(true); void load(); });
    s.on('occurrences:sync', (d: ComputedOccurrence[]) => { setItems(d); setOnline(true); });
    s.on('occurrence:event', (e: Omit<LiveEvent, 'at'>) => setEvent({ ...e, at: Date.now() }));
    void load();
    const poll = setInterval(() => { void load(); }, 5000);
    return () => { alive = false; clearInterval(poll); s.close(); };
  }, []);

  const merge = (next: Occurrence) => setItems((cur) => computeAll([...cur.filter((o) => o.protocol !== next.protocol), next]));

  return { items, online, loading, event, merge };
}
export type Live = ReturnType<typeof useLive>;
