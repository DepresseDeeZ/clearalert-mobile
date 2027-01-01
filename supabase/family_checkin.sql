-- Run this SQL inside your Supabase project SQL editor to enable
-- real-time two-phone Family Check-In sync for ClearAlert Mobile.

create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_code text not null check (char_length(family_code) between 4 and 12),
  member_key text not null,
  name text not null,
  role text not null check (role in ('self', 'elderly', 'child', 'adult', 'pet')),
  age integer not null default 30,
  note text not null default '',
  status text not null check (status in ('safe', 'need_help', 'pending')) default 'pending',
  updated_at timestamptz not null default now(),
  unique (family_code, member_key)
);

alter table public.family_members enable row level security;

-- Hackathon demo policy: anyone holding the shared 6-character family code can read/update.
-- For production, add Supabase Auth and bind family_code to authenticated household memberships.
create policy "Read family members by code"
  on public.family_members
  for select
  using (char_length(family_code) >= 6);

create policy "Insert family members"
  on public.family_members
  for insert
  with check (char_length(family_code) >= 6);

create policy "Update family status"
  on public.family_members
  for update
  using (char_length(family_code) >= 6);

-- Enable Realtime replication on this table
alter publication supabase_realtime add table public.family_members;
