create table if not exists public.veemoni_wallets (
  id text primary key,
  owner_name text not null,
  handle text not null,
  currency text not null default 'NGN',
  balance numeric not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.veemoni_contacts (
  id text primary key,
  name text not null,
  handle text not null,
  status text not null default '',
  accent text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.veemoni_messages (
  id uuid primary key,
  role text not null,
  text text not null,
  label text,
  created_at timestamptz not null default now()
);

create table if not exists public.veemoni_transfers (
  id uuid primary key,
  recipient_id text not null,
  recipient_name text not null,
  recipient_handle text not null,
  amount numeric not null,
  note text not null,
  reference text not null,
  balance_after numeric not null,
  status text not null default 'completed',
  created_at timestamptz not null default now()
);

insert into public.veemoni_wallets (id, owner_name, handle, currency, balance)
values ('wallet-demo', 'Ayo Okonkwo', '@ay0', 'NGN', 1245000)
on conflict (id) do update
set owner_name = excluded.owner_name,
    handle = excluded.handle,
    currency = excluded.currency,
    balance = excluded.balance,
    updated_at = now();

insert into public.veemoni_contacts (id, name, handle, status, accent)
values
  ('kemi', 'Kemi Afolabi', '@kemi', 'Available now', 'KA'),
  ('tola', 'Tola Mensah', '@tola', 'Banking at 9am', 'TM'),
  ('dami', 'Dami Bello', '@dami', 'Freelance payout', 'DB'),
  ('nuru', 'Nuru Hassan', '@nuru', 'On the move', 'NH')
on conflict (id) do nothing;

insert into public.veemoni_messages (id, role, text, label, created_at)
values
  (gen_random_uuid(), 'assistant', 'Welcome to Veemoni. Type a payment like "send 25,000 to Kemi for lunch" and I''ll handle the transfer inside chat.', 'system', now() - interval '12 minutes'),
  (gen_random_uuid(), 'user', 'Show my balance and recent activity.', null, now() - interval '11 minutes'),
  (gen_random_uuid(), 'assistant', 'Your wallet is ready. You have enough balance for another feature demo, and your recent transfers are synced below.', null, now() - interval '10 minutes')
on conflict do nothing;

insert into public.veemoni_transfers (
  id, recipient_id, recipient_name, recipient_handle, amount, note, reference, balance_after, status, created_at
)
values
  (gen_random_uuid(), 'kemi', 'Kemi Afolabi', '@kemi', 25000, 'Lunch for roadmap session', 'VEE-84219', 1220000, 'completed', now() - interval '2 hours'),
  (gen_random_uuid(), 'dami', 'Dami Bello', '@dami', 95000, 'Design sprint deposit', 'VEE-84205', 1120000, 'completed', now() - interval '3 hours')
on conflict do nothing;
