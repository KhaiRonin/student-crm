export type AppRole = 'client' | 'sales' | 'manager';
export type ConversationStatus = 'open' | 'pending' | 'closed';
export type MessageSenderType = 'client' | 'team';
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

export interface AuthContext {
  userId: string;
  profile: Profile;
}

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SUPABASE_ANON_KEY: string;
  FRONTEND_URL: string;
}

export const DEAL_STAGES: DealStage[] = [
  'new_lead',
  'contacted',
  'consultation_booked',
  'documents_requested',
  'application_started',
  'submitted',
  'won',
  'lost',
];

export const PIPELINE_STAGES: DealStage[] = DEAL_STAGES.filter(
  (s) => s !== 'won' && s !== 'lost',
);
