import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import type { ComputedOccurrence } from '@beira/shared';
import { BASE, listOccurrences } from './api';

export function useLive() {
  const [items, setItems] = useState<ComputedOccurrence[]>([]);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);

  const reload = async () => { try { setItems(await listOccurrences()); } catch { /* offline */ } setLoading(false); };

  useEffect(() => {
    void reload();
    const s = io(BASE, { transports: ['websocket'], reconnectionDelay: 2000 });
    s.on('connect', () => { setLive(true); void reload(); });
    s.on('disconnect', () => setLive(false));
    s.on('occurrences:sync', (d: ComputedOccurrence[]) => setItems(d));
    return () => { s.close(); };
  }, []);

  return { items, live, loading, reload };
}
