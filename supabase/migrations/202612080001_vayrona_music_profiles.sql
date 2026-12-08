create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  username_normalized text generated always as (lower(username)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_profiles_username_length check (char_length(username) between 3 and 24),
  constraint user_profiles_username_format check (username ~ '^[A-Za-z0-9_]+$'),
  constraint user_profiles_username_normalized_unique unique (username_normalized)
);

alter table public.user_profiles enable row level security;

create policy "Users can read their own profile"
on public.user_profiles for select to authenticated
using ((select auth.uid()) = id);

create policy "Users can create their own profile"
on public.user_profiles for insert to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.user_profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

grant select, insert, update on public.user_profiles to authenticated;
