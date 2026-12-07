-- First migration (plan 0.6): a profile and the tastes from A3 for every account, the anonymous
-- one included. Every table has row level security from the start: a user reaches only their
-- own rows. Profiles become readable by others when the community arrives (phase 4).

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- I1: name and avatar. Both empty for an anonymous account.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 60),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A3: four questions, each may stay unanswered. Option values are the codes of the A3 chips.
create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  diet text[] not null default '{}',
  cuisines text[] not null default '{}',
  avoided text[] not null default '{}',
  allergens text[] not null default '{}',
  burners smallint not null default 4 check (burners between 1 and 6),
  equipment text[] not null default '{}',
  -- Null until chosen: the app then follows the device region.
  units text check (units in ('metric', 'imperial')),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;

-- Rows are created by the trigger below, never by the client, and removed with the account.
create policy "profiles: owner reads"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles: owner updates"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "user_preferences: owner reads"
  on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_preferences: owner updates"
  on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Every new account, anonymous or not, gets its two rows at once.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
