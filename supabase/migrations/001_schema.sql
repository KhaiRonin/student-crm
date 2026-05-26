-- Student CRM schema

create type app_role as enum ('client', 'sales', 'manager');
create type conversation_status as enum ('open', 'pending', 'closed');
create type message_sender_type as enum ('client', 'team');
create type deal_stage as enum (
  'new_lead',
  'contacted',
  'consultation_booked',
  'documents_requested',
  'application_started',
  'submitted',
  'won',
  'lost'
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role app_role not null,
  created_at timestamptz not null default now()
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id),
  full_name text not null,
  email text not null,
  phone text,
  country text,
  target_country text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table conversation_threads (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  assigned_to uuid references profiles(id),
  subject text not null,
  status conversation_status not null default 'open',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table conversation_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references conversation_threads(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  sender_type message_sender_type not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table deals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  owner_id uuid references profiles(id),
  title text not null,
  stage deal_stage not null default 'new_lead',
  value_amount numeric(12, 2),
  value_currency text default 'USD',
  expected_intake text,
  lost_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table deal_stage_history (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  from_stage deal_stage,
  to_stage deal_stage not null,
  changed_by uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

create table deal_notes (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  author_id uuid not null references profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create index clients_email_idx on clients(email);
create index clients_profile_id_idx on clients(profile_id);
create index conversation_threads_client_id_idx on conversation_threads(client_id);
create index conversation_threads_assigned_to_idx on conversation_threads(assigned_to);
create index conversation_threads_status_idx on conversation_threads(status);
create index conversation_messages_thread_id_created_at_idx on conversation_messages(thread_id, created_at);
create index deals_client_id_idx on deals(client_id);
create index deals_owner_id_idx on deals(owner_id);
create index deals_stage_idx on deals(stage);
create index deal_stage_history_deal_id_created_at_idx on deal_stage_history(deal_id, created_at desc);
create index deal_notes_deal_id_created_at_idx on deal_notes(deal_id, created_at desc);

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    coalesce((new.raw_user_meta_data->>'role')::app_role, 'client')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

alter table profiles enable row level security;
alter table clients enable row level security;
alter table conversation_threads enable row level security;
alter table conversation_messages enable row level security;
alter table deals enable row level security;
alter table deal_stage_history enable row level security;
alter table deal_notes enable row level security;
