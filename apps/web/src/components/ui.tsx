import { CloudRain, Construction, Lightbulb, Trash2, Waves, type LucideIcon } from 'lucide-react';
import { STATUS_META, type Category, type ComputedOccurrence, type Status } from '@beira/shared';

export const CAT_ICON: Record<Category, LucideIcon> = {
  ENCHANTES_DRENAGEM: CloudRain, CONTENTORES_LIXO: Trash2, VIAS_BURACOS: Construction, ILUMINACAO: Lightbulb, SANEAMENTO: Waves
};

export function StatusPill({ status }: { status: Status }) {
  const m = STATUS_META[status];
  return <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ background: m.color }}>{m.label}</span>;
}

export function ScoreBadge({ o, size = 44 }: { o: ComputedOccurrence; size?: number }) {
  return (
    <div className="flex shrink-0 flex-col items-center justify-center rounded-full font-bold text-white" style={{ background: o.priority.color, width: size, height: size }} title={`Prioridade ${o.priority.label}`}>
      <span style={{ fontSize: size * 0.4, lineHeight: 1 }}>{o.priority.score}</span>
    </div>
  );
}

export function Breakdown({ o }: { o: ComputedOccurrence }) {
  const b = o.priority.breakdown;
  const rows: [string, number, number][] = [
    ['Categoria', b.category, 25], ['Risco', b.risk, 35],
    [`Confirmações ≤ 50 m (${o.priority.nearbyConfirmations})`, b.confirmations, 25], [`Tempo em aberto (${o.priority.hoursOpen} h)`, b.sla, 15]
  ];
  return (
    <div className="space-y-2 text-xs">
      {rows.map(([l, v, max]) => (
        <div key={l}>
          <div className="flex justify-between"><span>{l}</span><span className="font-semibold">{v} / {max}</span></div>
          <div className="h-1.5 rounded bg-sal"><div className="h-1.5 rounded" style={{ width: `${(v / max) * 100}%`, background: o.priority.color }} /></div>
        </div>
      ))}
      <div className="flex justify-between border-t border-linha pt-1.5 text-sm font-bold"><span>Score total (máx. 100)</span><span>{o.priority.score} · {o.priority.label}</span></div>
    </div>
  );
}
