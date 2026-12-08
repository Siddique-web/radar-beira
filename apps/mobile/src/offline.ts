import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NetworkError, submitReport, type PendingReport } from './api';

const KEY = 'beira_offline_queue_v1';
type QueueItem = { id: string; report: PendingReport };

async function readQueue(): Promise<QueueItem[]> {
  try { return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]'); } catch { return []; }
}
const writeQueue = (q: QueueItem[]) => AsyncStorage.setItem(KEY, JSON.stringify(q));

export async function enqueueReport(report: PendingReport) {
  const q = await readQueue();
  q.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, report });
  await writeQueue(q);
}

/** Envia a fila por ordem. Para na primeira falha de rede; descarta itens rejeitados pelo servidor (erro 4xx). */
export async function flushQueue(): Promise<string[]> {
  const sent: string[] = [];
  let q = await readQueue();
  while (q.length) {
    const [first, ...rest] = q;
    try { const o = await submitReport(first.report); sent.push(o.protocol); }
    catch (e) { if (e instanceof NetworkError) break; /* rejeitado pelo servidor: descartar */ }
    q = rest; await writeQueue(q);
  }
  return sent;
}

export function useConnection(onSynced?: (protocols: string[]) => void) {
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const flushing = useRef(false);
  const cb = useRef(onSynced);
  cb.current = onSynced;

  const refresh = useCallback(async () => setPending((await readQueue()).length), []);
  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try { const sent = await flushQueue(); if (sent.length) cb.current?.(sent); } finally { flushing.current = false; await refresh(); }
  }, [refresh]);

  useEffect(() => {
    void refresh();
    const unsub = NetInfo.addEventListener((s) => { const on = !!s.isConnected && s.isInternetReachable !== false; setOnline(on); if (on) void flush(); });
    const t = setInterval(() => { void flush(); }, 30_000);
    return () => { unsub(); clearInterval(t); };
  }, [flush, refresh]);

  return { online, pending, flush, refresh };
}
