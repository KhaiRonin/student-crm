import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running seed.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const demoUsers = [
  { email: 'client@demo.local', password: 'Demo1234!', fullName: 'Aruzhan Karim', role: 'client' },
  { email: 'sales@demo.local', password: 'Demo1234!', fullName: 'Aigerim Sales', role: 'sales' },
  { email: 'manager@demo.local', password: 'Demo1234!', fullName: 'Mira Manager', role: 'manager' },
];

async function ensureUser(user) {
  const { data: existing } = await supabase.auth.admin.listUsers();
  const found = existing.users.find((entry) => entry.email === user.email);
  if (found) {
    await ensureProfile(found.id, user.fullName, user.role);
    return found.id;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: user.email,
    password: user.password,
    email_confirm: true,
    user_metadata: { full_name: user.fullName, role: user.role },
  });

  if (error) throw error;
  await ensureProfile(data.user.id, user.fullName, user.role);
  return data.user.id;
}

async function ensureProfile(userId, fullName, role) {
  const { error } = await supabase.from('profiles').upsert(
    { id: userId, full_name: fullName, role },
    { onConflict: 'id' },
  );
  if (error) throw error;
}

async function main() {
  const ids = {};
  for (const user of demoUsers) {
    ids[user.role] = await ensureUser(user);
    console.log(`Ensured ${user.role}: ${user.email}`);
  }

  const { data: clientProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', ids.client)
    .single();

  let clientId;
  const { data: existingClient } = await supabase
    .from('clients')
    .select('id')
    .eq('profile_id', ids.client)
    .maybeSingle();

  if (existingClient) {
    clientId = existingClient.id;
  } else {
    const { data: createdClient, error } = await supabase
      .from('clients')
      .insert({
        profile_id: ids.client,
        full_name: 'Aruzhan Karim',
        email: 'aruzhan@example.com',
        phone: '+77000000000',
        country: 'Kazakhstan',
        target_country: 'Canada',
        created_by: ids.sales,
      })
      .select('*')
      .single();
    if (error) throw error;
    clientId = createdClient.id;
  }

  const { data: existingThread } = await supabase
    .from('conversation_threads')
    .select('id')
    .eq('client_id', clientId)
    .maybeSingle();

  if (!existingThread) {
    const { data: thread, error: threadError } = await supabase
      .from('conversation_threads')
      .insert({
        client_id: clientId,
        subject: 'Admission help',
        status: 'open',
      })
      .select('*')
      .single();
    if (threadError) throw threadError;

    await supabase.from('conversation_messages').insert({
      thread_id: thread.id,
      sender_id: ids.client,
      sender_type: 'client',
      body: 'I want to study business in Canada.',
    });
  }

  const { data: existingDeal } = await supabase
    .from('deals')
    .select('id')
    .eq('client_id', clientId)
    .maybeSingle();

  if (!existingDeal) {
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .insert({
        client_id: clientId,
        owner_id: ids.sales,
        title: 'Canada business program',
        stage: 'contacted',
        value_amount: 1200,
        value_currency: 'USD',
        expected_intake: 'Fall 2026',
      })
      .select('*')
      .single();
    if (dealError) throw dealError;

    await supabase.from('deal_stage_history').insert([
      { deal_id: deal.id, from_stage: null, to_stage: 'new_lead', changed_by: ids.sales },
      { deal_id: deal.id, from_stage: 'new_lead', to_stage: 'contacted', changed_by: ids.sales },
    ]);

    await supabase.from('deal_notes').insert({
      deal_id: deal.id,
      author_id: ids.sales,
      body: 'Client wants Canada or UK options.',
    });
  }

  console.log('Seed complete.');
  console.log('Demo users:');
  for (const user of demoUsers) {
    console.log(`- ${user.email} / ${user.password} (${user.role})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
