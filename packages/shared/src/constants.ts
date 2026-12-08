export const APP_NAME = 'Radar Beira';
export const APP_TAGLINE = 'a cidade em tempo real';

export const CATEGORIES = ['ENCHANTES_DRENAGEM', 'CONTENTORES_LIXO', 'VIAS_BURACOS', 'ILUMINACAO', 'SANEAMENTO'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_META: Record<Category, { label: string; hint: string; base: number }> = {
  ENCHANTES_DRENAGEM: { label: 'Enchentes / Drenagem', hint: 'Alagamentos, valas obstruídas, bocas-de-lobo entupidas', base: 25 },
  CONTENTORES_LIXO: { label: 'Contentores de Lixo', hint: 'Contentor cheio, danificado, ausente, lixeira irregular', base: 16 },
  VIAS_BURACOS: { label: 'Vias / Buracos', hint: 'Crateras, estrada degradada, erosão, bloqueio de via', base: 20 },
  ILUMINACAO: { label: 'Iluminação Pública', hint: 'Candeeiro apagado, poste danificado, cabos expostos', base: 14 },
  SANEAMENTO: { label: 'Saneamento', hint: 'Esgoto a céu aberto, tampa de saneamento partida ou ausente', base: 22 }
};

export const STATUSES = ['RECEBIDO', 'EM_ANALISE', 'ATRIBUIDO', 'EM_EXECUCAO', 'RESOLVIDO', 'REJEITADO_DUPLICADO'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_META: Record<Status, { label: string; color: string }> = {
  RECEBIDO: { label: 'Recebido', color: '#5B7C8D' },
  EM_ANALISE: { label: 'Em análise', color: '#8B5CF6' },
  ATRIBUIDO: { label: 'Atribuído', color: '#0E7490' },
  EM_EXECUCAO: { label: 'Em execução', color: '#D97706' },
  RESOLVIDO: { label: 'Resolvido', color: '#15803D' },
  REJEITADO_DUPLICADO: { label: 'Rejeitado / Duplicado', color: '#6B7280' }
};

export const CLOSED_STATUSES: Status[] = ['RESOLVIDO', 'REJEITADO_DUPLICADO'];
export const isOpenStatus = (s: Status) => !CLOSED_STATUSES.includes(s);

export const RISKS = ['MODERADO', 'ALTO', 'CRITICO'] as const;
export type Risk = (typeof RISKS)[number];
export const RISK_META: Record<Risk, { label: string; points: number }> = {
  MODERADO: { label: 'Moderado', points: 10 },
  ALTO: { label: 'Alto', points: 22 },
  CRITICO: { label: 'Crítico', points: 35 }
};

export const BEIRA_CENTER = { lat: -19.8436, lng: 34.8389 };

export const NEIGHBORHOODS: { name: string; lat: number; lng: number }[] = [
  { name: 'Ponta Gêa', lat: -19.8295, lng: 34.8535 },
  { name: 'Macuti', lat: -19.833, lng: 34.87 },
  { name: 'Palmeiras', lat: -19.8215, lng: 34.8585 },
  { name: 'Chaimite', lat: -19.8235, lng: 34.847 },
  { name: 'Munhava', lat: -19.802, lng: 34.879 },
  { name: 'Manga', lat: -19.8, lng: 34.833 },
  { name: 'Matacuane', lat: -19.8115, lng: 34.847 },
  { name: 'Esturro', lat: -19.835, lng: 34.8395 },
  { name: 'Chipangara', lat: -19.8415, lng: 34.839 },
  { name: 'Maraza', lat: -19.819, lng: 34.864 },
  { name: 'Vaz', lat: -19.826, lng: 34.842 },
  { name: 'Inhamízua', lat: -19.856, lng: 34.8 },
  { name: 'Ndunda', lat: -19.812, lng: 34.825 }
];

export const TEAMS = [
  'Equipa de Drenagem',
  'Equipa de Resíduos Sólidos',
  'Equipa de Estradas',
  'Equipa de Iluminação Pública',
  'Equipa de Saneamento'
];

export const CONFIRM_RADIUS_METERS = 50;
