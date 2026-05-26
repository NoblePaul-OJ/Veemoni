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
  ('amara-okafor', 'Amara Okafor', '@amara', 'Rent split ready', 'AO'),
  ('ayo-bakare', 'Ayo Bakare', '@ayo', 'Available now', 'AB'),
  ('bisi-adewale', 'Bisi Adewale', '@bisi', 'Study group', 'BA'),
  ('bola-ibrahim', 'Bola Ibrahim', '@bola', 'Shared bills', 'BI'),
  ('chika-emeka', 'Chika Emeka', '@chika', 'Event vendor', 'CE'),
  ('chioma-nwosu', 'Chioma Nwosu', '@chioma', 'Online now', 'CN'),
  ('dami-bello', 'Dami Bello', '@dami', 'Freelance payout', 'DB'),
  ('daniel-uduak', 'Daniel Uduak', '@daniel', 'Travel split', 'DU'),
  ('ekaette-umo', 'Ekaette Umo', '@ekaette', 'Family wallet', 'EU'),
  ('emeka-obi', 'Emeka Obi', '@emeka', 'Invoice ready', 'EO'),
  ('femi-alade', 'Femi Alade', '@femi', 'Available now', 'FA'),
  ('fatima-yusuf', 'Fatima Yusuf', '@fatima', 'Market run', 'FY'),
  ('gideon-ese', 'Gideon Ese', '@gideon', 'Project payout', 'GE'),
  ('grace-owolabi', 'Grace Owolabi', '@grace', 'Savings circle', 'GO'),
  ('halima-sani', 'Halima Sani', '@halima', 'School fees', 'HS'),
  ('henry-okoro', 'Henry Okoro', '@henry', 'Lunch split', 'HO'),
  ('ifeoma-eze', 'Ifeoma Eze', '@ifeoma', 'Online now', 'IE'),
  ('ibrahim-musa', 'Ibrahim Musa', '@ibrahim', 'Delivery rider', 'IM'),
  ('jadesola-akin', 'Jadesola Akin', '@jadesola', 'Rent group', 'JA'),
  ('john-ene', 'John Ene', '@john', 'Ready to receive', 'JE'),
  ('kemi-afolabi', 'Kemi Afolabi', '@kemi', 'Available now', 'KA'),
  ('kunle-ajayi', 'Kunle Ajayi', '@kunle', 'Business wallet', 'KA'),
  ('laila-bello', 'Laila Bello', '@laila', 'Food order', 'LB'),
  ('luke-okafor', 'Luke Okafor', '@luke', 'Transport fare', 'LO'),
  ('maryam-abubakar', 'Maryam Abubakar', '@maryam', 'Available now', 'MA'),
  ('michael-ade', 'Michael Ade', '@michael', 'Gym dues', 'MA'),
  ('noble-igwe', 'Noble Igwe', '@noble', 'Presentation contact', 'NI'),
  ('nuru-hassan', 'Nuru Hassan', '@nuru', 'On the move', 'NH'),
  ('opeyemi-lawal', 'Opeyemi Lawal', '@opeyemi', 'Group trip', 'OL'),
  ('osaze-edo', 'Osaze Edo', '@osaze', 'Ticket refund', 'OE'),
  ('precious-ude', 'Precious Ude', '@precious', 'Online now', 'PU'),
  ('paul-essien', 'Paul Essien', '@paul', 'Church dues', 'PE'),
  ('queen-adamu', 'Queen Adamu', '@queen', 'Savings partner', 'QA'),
  ('qudus-balogun', 'Qudus Balogun', '@qudus', 'Vendor wallet', 'QB'),
  ('rachael-obi', 'Rachael Obi', '@rachael', 'Ready to receive', 'RO'),
  ('ridwan-salami', 'Ridwan Salami', '@ridwan', 'Data refund', 'RS'),
  ('sade-olaniyan', 'Sade Olaniyan', '@sade', 'Available now', 'SO'),
  ('samuel-etta', 'Samuel Etta', '@samuel', 'Design invoice', 'SE'),
  ('tola-mensah', 'Tola Mensah', '@tola', 'Banking at 9am', 'TM'),
  ('temi-adebayo', 'Temi Adebayo', '@temi', 'Dinner split', 'TA'),
  ('uche-nnamdi', 'Uche Nnamdi', '@uche', 'Utility bills', 'UN'),
  ('udoka-amaechi', 'Udoka Amaechi', '@udoka', 'Online now', 'UA'),
  ('victor-ehis', 'Victor Ehis', '@victor', 'Ready to receive', 'VE'),
  ('vivian-okoye', 'Vivian Okoye', '@vivian', 'Birthday group', 'VO'),
  ('wale-fashola', 'Wale Fashola', '@wale', 'Business lunch', 'WF'),
  ('wendy-udo', 'Wendy Udo', '@wendy', 'Campus wallet', 'WU'),
  ('xavier-adeleke', 'Xavier Adeleke', '@xavier', 'Event ticket', 'XA'),
  ('xena-okorie', 'Xena Okorie', '@xena', 'Available now', 'XO'),
  ('yemi-ogun', 'Yemi Ogun', '@yemi', 'Football dues', 'YO'),
  ('yusuf-bello', 'Yusuf Bello', '@yusuf', 'Market delivery', 'YB'),
  ('zainab-ali', 'Zainab Ali', '@zainab', 'Online now', 'ZA'),
  ('zion-okwu', 'Zion Okwu', '@zion', 'Music session', 'ZO')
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
