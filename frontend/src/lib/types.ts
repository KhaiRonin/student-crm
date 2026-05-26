export type AppRole = 'client' | 'sales' | 'manager';
export type ConversationStatus = 'open' | 'pending' | 'closed';
export type DealStage =
  | 'new_lead'
  | 'contacted'
  | 'consultation_booked'
  | 'documents_requested'
  | 'application_started'
  | 'submitted'
  | 'won'
  | 'lost';

export interface Profile {
  id: string;
  full_name: string;
  role: AppRole;
  created_at: string;
}

export const PIPELINE_STAGES: DealStage[] = [
  'new_lead',
  'contacted',
  'consultation_booked',
  'documents_requested',
  'application_started',
  'submitted',
];

export const ALL_DEAL_STAGES: DealStage[] = [...PIPELINE_STAGES, 'won', 'lost'];
