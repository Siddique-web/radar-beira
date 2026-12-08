import type { ComputedOccurrence, NewOccurrenceInput } from '@beira/shared';

export const BASE: string = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';
export class NetworkError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try { r = await fetch(BASE + path, init); } catch { throw new NetworkError('Sem ligação ao servidor.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error ?? `Erro ${r.status}`);
  return j as T;
}

export const listOccurrences = () => request<ComputedOccurrence[]>('/api/occurrences');
export const getOccurrence = (p: string) => request<ComputedOccurrence>(`/api/occurrences/${encodeURIComponent(p.trim().toUpperCase())}`);
export const confirmOccurrence = (p: string) => request<ComputedOccurrence>(`/api/occurrences/${p}/confirm`, { method: 'POST' });
export const mediaUrl = (u?: string) => (u ? (u.startsWith('http') ? u : BASE + u) : undefined);

export type PendingReport = NewOccurrenceInput & { photoUri?: string };

export function submitReport(r: PendingReport): Promise<ComputedOccurrence> {
  const fd = new FormData();
  fd.append('category', r.category); fd.append('risk', r.risk); fd.append('lat', String(r.lat)); fd.append('lng', String(r.lng));
  fd.append('neighborhood', r.neighborhood); fd.append('description', r.description);
  if (r.reporterName) fd.append('reporterName', r.reporterName);
  if (r.photoUri) fd.append('photo', { uri: r.photoUri, name: 'foto.jpg', type: 'image/jpeg' } as unknown as Blob);
  return request<ComputedOccurrence>('/api/occurrences', { method: 'POST', body: fd });
}
