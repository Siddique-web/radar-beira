import { CATEGORIES, NEIGHBORHOODS, isOpenStatus, type Category } from './constants';
import type { ComputedOccurrence } from './types';

export interface Summary {
  total: number; open: number; critical: number; inExecution: number; resolved: number; avgResolutionHours: number;
  byNeighborhood: Record<string, { total: number; open: number; critical: number }>;
  byCategory: Record<Category, { total: number; open: number }>;
  matrix: Record<string, Record<Category, number>>;
}

export function summarize(list: ComputedOccurrence[]): Summary {
  const byNeighborhood: Summary['byNeighborhood'] = {};
  const matrix: Summary['matrix'] = {};
  const byCategory = {} as Summary['byCategory'];
  for (const n of NEIGHBORHOODS) {
    byNeighborhood[n.name] = { total: 0, open: 0, critical: 0 };
    matrix[n.name] = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
  }
  for (const c of CATEGORIES) byCategory[c] = { total: 0, open: 0 };
  let resolvedHours = 0, resolved = 0;
  for (const o of list) {
    const open = isOpenStatus(o.status);
    const nb = (byNeighborhood[o.neighborhood] ??= { total: 0, open: 0, critical: 0 });
    matrix[o.neighborhood] ??= Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
    nb.total++; byCategory[o.category].total++;
    if (open) { nb.open++; byCategory[o.category].open++; matrix[o.neighborhood][o.category]++; if (o.priority.level === 'CRITICA') nb.critical++; }
    if (o.status === 'RESOLVIDO') { resolved++; resolvedHours += o.priority.hoursOpen; }
  }
  return {
    total: list.length,
    open: list.filter((o) => isOpenStatus(o.status)).length,
    critical: list.filter((o) => isOpenStatus(o.status) && o.priority.level === 'CRITICA').length,
    inExecution: list.filter((o) => o.status === 'EM_EXECUCAO').length,
    resolved,
    avgResolutionHours: resolved ? Math.round(resolvedHours / resolved) : 0,
    byNeighborhood, byCategory, matrix
  };
}
