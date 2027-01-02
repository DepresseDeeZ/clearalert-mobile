-- ClearAlert Postgres Schema with strict Row Level Security (RLS)
-- Compatible with Supabase Postgres 15+ and Google OAuth (auth.users).

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'User',
  language text not null default 'en' check (language in ('en', 'hi', 'de')),
  family_code text not null default 'CA-4829',
  profile_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.supplies (
  user_id uuid primary key references auth.users(id) on delete cascade,
  items_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.family_rooms (
  code text primary key check (code ~ '^[A-Z0-9-]{4,12}$'),
  owner_id uuid references auth.users(id) on delete set null,
  members_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_family_code on public.profiles (family_code);
create index if not exists idx_family_rooms_owner_id on public.family_rooms (owner_id);

alter table public.profiles enable row level security;
alter table public.supplies enable row level security;
alter table public.family_rooms enable row level security;

-- profiles: users can read, insert, and update only their own row
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- supplies: users can read, insert, and update only their own row
drop policy if exists "supplies_select_own" on public.supplies;
create policy "supplies_select_own" on public.supplies
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "supplies_insert_own" on public.supplies;
create policy "supplies_insert_own" on public.supplies
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "supplies_update_own" on public.supplies;
create policy "supplies_update_own" on public.supplies
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- family_rooms: authenticated users who own the room or match their own family_code
drop policy if exists "family_rooms_select_member" on public.family_rooms;
create policy "family_rooms_select_member" on public.family_rooms
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.family_code = family_rooms.code
    )
  );

drop policy if exists "family_rooms_insert_own" on public.family_rooms;
create policy "family_rooms_insert_own" on public.family_rooms
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "family_rooms_update_member" on public.family_rooms;
create policy "family_rooms_update_member" on public.family_rooms
  for update to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.family_code = family_rooms.code
    )
  )
  with check (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.user_id = (select auth.uid()) and p.family_code = family_rooms.code
    )
  );
