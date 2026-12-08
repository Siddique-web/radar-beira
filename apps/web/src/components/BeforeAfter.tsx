import { useState } from 'react';
import { mediaUrl } from '../lib';

export default function BeforeAfter({ before, after }: { before?: string; after?: string }) {
  const [pos, setPos] = useState(50);
  const b = mediaUrl(before), a = mediaUrl(after);
  if (!a) return null;
  return (
    <div className="space-y-2">
      <div className="relative aspect-[16/10] w-full select-none overflow-hidden rounded-xl bg-sal">
        {b && <img src={b} alt="Antes da intervenção" className="absolute inset-0 h-full w-full object-cover" />}
        <img src={a} alt="Depois da intervenção" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} />
        <div className="absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }} />
        <span className="absolute left-2 top-2 rounded bg-ink/80 px-2 py-0.5 text-xs font-semibold text-white">Antes</span>
        <span className="absolute right-2 top-2 rounded bg-mangal px-2 py-0.5 text-xs font-semibold text-white">Depois</span>
      </div>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} className="w-full accent-mangal" aria-label="Comparar antes e depois" />
    </div>
  );
}
