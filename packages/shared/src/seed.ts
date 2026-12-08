import type { Category, Risk, Status } from './constants';
import { NEIGHBORHOODS } from './constants';
import { formatProtocol } from './factory';
import type { HistoryEntry, Occurrence } from './types';

export interface SeedDef {
  cat: Category; risk: Risk; nb: string; dLat: number; dLng: number; desc: string;
  status: Status; hours: number; conf: number; assignee?: string;
}

const E = 'ENCHANTES_DRENAGEM', C = 'CONTENTORES_LIXO', V = 'VIAS_BURACOS', I = 'ILUMINACAO', S = 'SANEAMENTO';

export const SEED_DEFS: SeedDef[] = [
  { cat: E, risk: 'CRITICO', nb: 'Munhava', dLat: 0, dLng: 0, desc: 'Água parada há dias invade os quintais e a entrada das casas.', status: 'EM_ANALISE', hours: 80, conf: 3 },
  { cat: E, risk: 'ALTO', nb: 'Munhava', dLat: 0.0002, dLng: 0.0002, desc: 'Vala obstruída com lixo junto à escola, a água não escoa.', status: 'RECEBIDO', hours: 50, conf: 1 },
  { cat: E, risk: 'CRITICO', nb: 'Chaimite', dLat: 0.001, dLng: -0.001, desc: 'Boca-de-lobo entupida provoca alagamento da via a cada chuva.', status: 'ATRIBUIDO', hours: 60, conf: 2, assignee: 'Equipa de Drenagem' },
  { cat: E, risk: 'MODERADO', nb: 'Manga', dLat: -0.001, dLng: 0.002, desc: 'Poça extensa na berma da estrada, drenagem lenta.', status: 'RECEBIDO', hours: 10, conf: 0 },
  { cat: C, risk: 'ALTO', nb: 'Esturro', dLat: 0.0008, dLng: 0.0006, desc: 'Contentor cheio e lixo espalhado à volta, mau cheiro.', status: 'EM_EXECUCAO', hours: 40, conf: 2, assignee: 'Equipa de Resíduos Sólidos' },
  { cat: C, risk: 'MODERADO', nb: 'Macuti', dLat: 0.001, dLng: -0.001, desc: 'Contentor danificado, sem tampa.', status: 'RECEBIDO', hours: 20, conf: 0 },
  { cat: C, risk: 'ALTO', nb: 'Chipangara', dLat: -0.001, dLng: 0.001, desc: 'Lixeira irregular junto ao mercado.', status: 'EM_ANALISE', hours: 30, conf: 1 },
  { cat: C, risk: 'MODERADO', nb: 'Palmeiras', dLat: 0.0006, dLng: 0.0008, desc: 'Sem contentor no cruzamento, lixo no passeio.', status: 'RESOLVIDO', hours: 150, conf: 0, assignee: 'Equipa de Resíduos Sólidos' },
  { cat: V, risk: 'CRITICO', nb: 'Ponta Gêa', dLat: -0.001, dLng: 0.0015, desc: 'Cratera profunda na faixa de rodagem, risco de acidente.', status: 'ATRIBUIDO', hours: 75, conf: 4, assignee: 'Equipa de Estradas' },
  { cat: V, risk: 'ALTO', nb: 'Vaz', dLat: 0.0008, dLng: -0.0008, desc: 'Estrada degradada com vários buracos seguidos.', status: 'RECEBIDO', hours: 26, conf: 1 },
  { cat: V, risk: 'ALTO', nb: 'Inhamízua', dLat: 0.002, dLng: 0.001, desc: 'Erosão ameaça levar parte da estrada.', status: 'EM_EXECUCAO', hours: 100, conf: 2, assignee: 'Equipa de Estradas' },
  { cat: V, risk: 'MODERADO', nb: 'Matacuane', dLat: -0.0008, dLng: 0.0005, desc: 'Buraco pequeno na saída do bairro.', status: 'RESOLVIDO', hours: 200, conf: 0, assignee: 'Equipa de Estradas' },
  { cat: I, risk: 'ALTO', nb: 'Maraza', dLat: 0.001, dLng: 0.001, desc: 'Candeeiros apagados em todo o quarteirão, zona escura à noite.', status: 'RECEBIDO', hours: 55, conf: 2 },
  { cat: I, risk: 'CRITICO', nb: 'Ndunda', dLat: 0.0007, dLng: -0.001, desc: 'Poste inclinado com cabos expostos junto a casas.', status: 'EM_ANALISE', hours: 15, conf: 1 },
  { cat: I, risk: 'MODERADO', nb: 'Macuti', dLat: -0.0006, dLng: 0.0012, desc: 'Candeeiro intermitente.', status: 'RESOLVIDO', hours: 120, conf: 0, assignee: 'Equipa de Iluminação Pública' },
  { cat: I, risk: 'MODERADO', nb: 'Chaimite', dLat: -0.0009, dLng: 0.0009, desc: 'Candeeiro apagado (reporte repetido).', status: 'REJEITADO_DUPLICADO', hours: 18, conf: 0 },
  { cat: S, risk: 'CRITICO', nb: 'Manga', dLat: 0.0009, dLng: -0.0012, desc: 'Esgoto a céu aberto corre pela rua.', status: 'EM_EXECUCAO', hours: 90, conf: 3, assignee: 'Equipa de Saneamento' },
  { cat: S, risk: 'ALTO', nb: 'Esturro', dLat: -0.001, dLng: -0.0008, desc: 'Tampa de saneamento partida no passeio.', status: 'RECEBIDO', hours: 8, conf: 0 },
  { cat: S, risk: 'ALTO', nb: 'Munhava', dLat: -0.0012, dLng: -0.001, desc: 'Tampa em falta, buraco aberto no passeio.', status: 'RECEBIDO', hours: 70, conf: 1 },
  { cat: S, risk: 'MODERADO', nb: 'Chipangara', dLat: 0.0007, dLng: -0.0009, desc: 'Cheiro forte, caixa de visita a transbordar.', status: 'ATRIBUIDO', hours: 35, conf: 0, assignee: 'Equipa de Saneamento' }
];

const PATH: Status[] = ['RECEBIDO', 'EM_ANALISE', 'ATRIBUIDO', 'EM_EXECUCAO', 'RESOLVIDO'];
const NOTES: Partial<Record<Status, string>> = {
  RECEBIDO: 'Ocorrência registada pelo cidadão.', EM_ANALISE: 'Em verificação pela equipa técnica do CMB.',
  ATRIBUIDO: 'Atribuída à equipa responsável.', EM_EXECUCAO: 'Equipa no terreno a executar a intervenção.',
  RESOLVIDO: 'Intervenção concluída.', REJEITADO_DUPLICADO: 'Ocorrência duplicada de um reporte já em tratamento.'
};

export function buildSeed(now: number): Occurrence[] {
  return SEED_DEFS.map((d, i) => {
    const nb = NEIGHBORHOODS.find((n) => n.name === d.nb)!;
    const created = now - d.hours * 3_600_000;
    const steps: Status[] = d.status === 'REJEITADO_DUPLICADO' ? ['RECEBIDO', 'REJEITADO_DUPLICADO'] : PATH.slice(0, PATH.indexOf(d.status) + 1);
    const span = d.hours * 0.5 * 3_600_000;
    const history: HistoryEntry[] = steps.map((s, k) => ({
      status: s, at: new Date(created + (steps.length === 1 ? 0 : (k * span) / (steps.length - 1))).toISOString(), note: NOTES[s]
    }));
    const last = history[history.length - 1].at;
    const resolved = d.status === 'RESOLVIDO';
    return {
      protocol: formatProtocol(i + 1, 2026), category: d.cat, risk: d.risk, status: d.status,
      lat: +(nb.lat + d.dLat).toFixed(6), lng: +(nb.lng + d.dLng).toFixed(6), neighborhood: d.nb, description: d.desc,
      photoUrl: '/demo/antes.svg', resolutionPhotoUrl: resolved ? '/demo/depois.svg' : undefined,
      assignee: d.assignee, confirmations: d.conf, createdAt: new Date(created).toISOString(), updatedAt: last,
      resolvedAt: resolved ? last : undefined, history
    };
  });
}
