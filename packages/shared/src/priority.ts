import { CATEGORY_META, CONFIRM_RADIUS_METERS, RISK_META, isOpenStatus, type Category, type Risk } from './constants';
import { haversineMeters } from './geo';
import type { ComputedOccurrence, Occurrence, PriorityLevel, PriorityResult } from './types';

export const LEVEL_META: Record<PriorityLevel, { label: string; color: string; min: number }> = {
  CRITICA: { label: 'Crítica', color: '#D6342C', min: 80 },
  ALTA: { label: 'Alta', color: '#EA7B1E', min: 55 },
  MEDIA: { label: 'Média', color: '#E0A800', min: 30 },
  BAIXA: { label: 'Baixa', color: '#2F7DD1', min: 0 }
};

export function levelFromScore(score: number): PriorityLevel {
  if (score >= 80) return 'CRITICA';
  if (score >= 55) return 'ALTA';
  if (score >= 30) return 'MEDIA';
  return 'BAIXA';
}

/** Pontos de SLA: 0–24h = 0 | 24–48h = 5 | 48–72h = 10 | >72h = 15 */
export function slaPoints(hoursOpen: number): number {
  if (hoursOpen > 72) return 15;
  if (hoursOpen >= 48) return 10;
  if (hoursOpen >= 24) return 5;
  return 0;
}

export interface PriorityInput {
  category: Category;
  risk: Risk;
  /** Confirmações na mesma categoria dentro de 50 m (inclui reportes vizinhos) */
  nearbyConfirmations: number;
  hoursOpen: number;
}

export function calculatePriorityScore(input: PriorityInput): PriorityResult {
  const category = CATEGORY_META[input.category].base;
  const risk = RISK_META[input.risk].points;
  const confirmations = Math.min(25, Math.max(0, input.nearbyConfirmations) * 5);
  const sla = slaPoints(input.hoursOpen);
  const score = Math.min(100, category + risk + confirmations + sla);
  const level = levelFromScore(score);
  return {
    score, level, label: LEVEL_META[level].label, color: LEVEL_META[level].color,
    breakdown: { category, risk, confirmations, sla },
    nearbyConfirmations: input.nearbyConfirmations,
    hoursOpen: Math.round(input.hoursOpen * 10) / 10
  };
}

export function hoursOpenOf(o: Occurrence, now: number): number {
  const end = isOpenStatus(o.status) ? now : new Date(o.resolvedAt ?? o.updatedAt).getTime();
  return Math.max(0, (end - new Date(o.createdAt).getTime()) / 3_600_000);
}

/**
 * Confirmações próximas = confirmações explícitas ("Eu também vejo aqui") das ocorrências abertas da mesma
 * categoria num raio de 50 m (incluindo a própria) + cada reporte vizinho adicional (conta como confirmação).
 */
export function countNearbyConfirmations(o: Occurrence, all: Occurrence[]): number {
  const cluster = all.filter(
    (x) => x.category === o.category && (x.protocol === o.protocol || isOpenStatus(x.status)) &&
      haversineMeters(o, x) <= CONFIRM_RADIUS_METERS
  );
  const explicit = cluster.reduce((s, x) => s + x.confirmations, 0);
  return explicit + Math.max(0, cluster.length - 1);
}

export function computeAll(list: Occurrence[], now = Date.now()): ComputedOccurrence[] {
  return list
    .map((o) => ({
      ...o,
      priority: calculatePriorityScore({
        category: o.category, risk: o.risk,
        nearbyConfirmations: countNearbyConfirmations(o, list), hoursOpen: hoursOpenOf(o, now)
      })
    }))
    .sort((a, b) => b.priority.score - a.priority.score);
}
