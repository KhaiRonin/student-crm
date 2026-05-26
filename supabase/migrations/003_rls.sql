-- Row Level Security policies for Realtime and direct client reads

create or replace function public.current_user_role()
returns app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.my_client_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.clients where profile_id = auth.uid() limit 1;
$$;

create policy profiles_select_own on profiles
  for select using (id = auth.uid());

create policy profiles_select_team on profiles
  for select using (public.current_user_role() in ('sales', 'manager'));

create policy clients_select_own on clients
  for select using (profile_id = auth.uid());

create policy clients_select_team on clients
  for select using (public.current_user_role() in ('sales', 'manager'));

create policy conversation_threads_select_client on conversation_threads
  for select using (client_id = public.my_client_id());

create policy conversation_threads_select_sales on conversation_threads
  for select using (
    public.current_user_role() = 'sales'
    and (assigned_to = auth.uid() or assigned_to is null)
  );

create policy conversation_threads_select_manager on conversation_threads
  for select using (public.current_user_role() = 'manager');

create policy conversation_messages_select on conversation_messages
  for select using (
    exists (
      select 1 from conversation_threads t
      where t.id = conversation_messages.thread_id
      and (
        t.client_id = public.my_client_id()
        or (public.current_user_role() = 'sales' and (t.assigned_to = auth.uid() or t.assigned_to is null))
        or public.current_user_role() = 'manager'
      )
    )
  );

create policy deals_select_client on deals
  for select using (client_id = public.my_client_id());

create policy deals_select_sales on deals
  for select using (
    public.current_user_role() = 'sales'
    and (owner_id = auth.uid() or owner_id is null)
  );

create policy deals_select_manager on deals
  for select using (public.current_user_role() = 'manager');

create policy deal_stage_history_select on deal_stage_history
  for select using (
    exists (
      select 1 from deals d
      where d.id = deal_stage_history.deal_id
      and (
        d.client_id = public.my_client_id()
        or (public.current_user_role() = 'sales' and (d.owner_id = auth.uid() or d.owner_id is null))
        or public.current_user_role() = 'manager'
      )
    )
  );

create policy deal_notes_select on deal_notes
  for select using (
    exists (
      select 1 from deals d
      where d.id = deal_notes.deal_id
      and (
        d.client_id = public.my_client_id()
        or (public.current_user_role() = 'sales' and (d.owner_id = auth.uid() or d.owner_id is null))
        or public.current_user_role() = 'manager'
      )
    )
  );
