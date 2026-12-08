import type { HistoryEntry, NewOccurrenceInput, Occurrence, StatusUpdateInput } from './types';

export const formatProtocol = (seq: number, year = new Date().getFullYear()) => `BEI-${year}-${String(seq).padStart(4, '0')}`;
export const isValidProtocol = (p: string) => /^BEI-\d{4}-\d{4,}$/.test(p.trim().toUpperCase());

export function createOccurrence(input: NewOccurrenceInput, seq: number, photoUrl?: string, now = Date.now()): Occurrence {
  const at = new Date(now).toISOString();
  return {
    protocol: formatProtocol(seq, new Date(now).getFullYear()),
    ...input,
    status: 'RECEBIDO',
    photoUrl,
    confirmations: 0,
    createdAt: at,
    updatedAt: at,
    history: [{ status: 'RECEBIDO', at, note: 'Ocorrência registada pelo cidadão.' }]
  };
}

export function applyStatus(o: Occurrence, p: StatusUpdateInput, now = Date.now()): Occurrence {
  const at = new Date(now).toISOString();
  const entry: HistoryEntry = { status: p.status, at, note: p.note || undefined, by: p.by };
  return {
    ...o,
    status: p.status,
    assignee: p.assignee || o.assignee,
    resolutionPhotoUrl: p.resolutionPhotoUrl ?? o.resolutionPhotoUrl,
    resolvedAt: p.status === 'RESOLVIDO' ? at : undefined,
    updatedAt: at,
    history: [...o.history, entry]
  };
}

export function applyConfirmation(o: Occurrence, now = Date.now()): Occurrence {
  return { ...o, confirmations: o.confirmations + 1, updatedAt: new Date(now).toISOString() };
}
