import type { Category, Risk, Status } from './constants';

export interface HistoryEntry { status: Status; at: string; note?: string; by?: string }

export interface Occurrence {
  protocol: string;
  category: Category;
  risk: Risk;
  status: Status;
  lat: number;
  lng: number;
  neighborhood: string;
  description: string;
  photoUrl?: string;
  resolutionPhotoUrl?: string;
  reporterName?: string;
  assignee?: string;
  confirmations: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  history: HistoryEntry[];
}

export type PriorityLevel = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAIXA';

export interface PriorityBreakdown { category: number; risk: number; confirmations: number; sla: number }

export interface PriorityResult {
  score: number;
  level: PriorityLevel;
  label: string;
  color: string;
  breakdown: PriorityBreakdown;
  nearbyConfirmations: number;
  hoursOpen: number;
}

export interface ComputedOccurrence extends Occurrence { priority: PriorityResult }

export interface NewOccurrenceInput {
  category: Category;
  risk: Risk;
  lat: number;
  lng: number;
  neighborhood: string;
  description: string;
  reporterName?: string;
}

export interface StatusUpdateInput { status: Status; note?: string; assignee?: string; by?: string; resolutionPhotoUrl?: string }
