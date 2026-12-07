-- H3 · Історія готувань syncs from the device like the book (owner decision 07.12.2026, Т94;
-- docs/02-architecture.md, «Синхронізація «спершу на пристрої»»). Additive only.
--
-- One row per dish of a finished cooking session, as the `history` store keeps it. The id is made
-- on the device (`<sessionId>:<recipeId>`), so an entry recorded offline keeps its key; the key is
-- unique per owner, like `saved_recipes`. A deleted entry gets `deleted_at`, so another device
-- learns about it. The recipe is not a foreign key: an entry outlives its recipe, and a recipe
-- that exists only on the device still has a history.

create table public.cooking_history (
  -- Filled by the server: a guest's offline entry lands in the account that finally sends it.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  session_id text not null check (char_length(session_id) between 1 and 100),
  recipe_id text not null check (char_length(recipe_id) between 1 and 100),
  -- The dish name when it was cooked; the recipe may be renamed or gone later.
  title text not null check (char_length(title) <= 200),
  servings smallint not null check (servings between 1 and 100),
  cooked_at timestamptz not null,
  elapsed_sec integer not null check (elapsed_sec >= 0),
  -- F7 stars; null until rated.
  rating smallint check (rating is null or rating between 1 and 5),
  -- F7: { file, caption, isPublic }. `file` is a path in `recipe-media/<userId>/history/…`.
  photo jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  field_clock jsonb not null default '{}',
  primary key (user_id, id)
);

-- Receiving other devices' rows reads by `updated_at` (the sync cursor).
create index cooking_history_user_updated_idx on public.cooking_history (user_id, updated_at);

create trigger cooking_history_set_updated_at before update on public.cooking_history
  for each row execute function public.set_updated_at();

alter table public.cooking_history enable row level security;

create policy "cooking_history: owner reads" on public.cooking_history for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "cooking_history: owner inserts" on public.cooking_history for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy "cooking_history: owner updates" on public.cooking_history for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "cooking_history: owner deletes" on public.cooking_history for delete
  to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.cooking_history to authenticated;
grant select, insert, update, delete on public.cooking_history to service_role;

-- The nightly cleanup keeps an anonymous account that has a cooking history, like one with a
-- book or a shopping list. The same function as in
-- 20261216120000_cleanup_anonymous_accounts_stricter.sql, with one more check.
create or replace function private.abandoned_anonymous_accounts(idle interval)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
    from auth.users u
   where u.is_anonymous
     and greatest(
           u.created_at,
           coalesce(u.last_sign_in_at, u.created_at),
           coalesce(u.updated_at, u.created_at),
           coalesce(
             (select max(greatest(s.updated_at, s.refreshed_at at time zone 'utc'))
                from auth.sessions s
               where s.user_id = u.id),
             u.created_at
           )
         ) < now() - idle
     and not exists (select 1 from public.recipes r where r.author_id = u.id)
     and not exists (select 1 from public.saved_recipes x where x.user_id = u.id)
     and not exists (select 1 from public.notes x where x.user_id = u.id)
     and not exists (select 1 from public.collections x where x.user_id = u.id)
     and not exists (select 1 from public.shopping_items x where x.user_id = u.id)
     and not exists (select 1 from public.cooking_history x where x.user_id = u.id)
     and not exists (select 1 from public.subscriptions x where x.user_id = u.id)
     and not exists (select 1 from public.comments x where x.author_id = u.id)
     and not exists (select 1 from public.comment_likes x where x.user_id = u.id)
     and not exists (select 1 from public.cooked_photos x where x.author_id = u.id)
     and not exists (select 1 from public.cooked_photo_likes x where x.user_id = u.id)
     and not exists (
           select 1 from public.friend_requests x where x.from_id = u.id or x.to_id = u.id
         )
     and not exists (select 1 from public.friend_invites x where x.inviter_id = u.id)
     and not exists (
           select 1 from public.blocks x where x.blocker_id = u.id or x.blocked_id = u.id
         )
     and not exists (
           select 1 from public.reports x where x.reporter_id = u.id or x.target_user_id = u.id
         )
     and not exists (
           select 1 from storage.objects o
            where o.bucket_id in ('recipe-media', 'community-media', 'avatars')
              and (storage.foldername(o.name))[1] = u.id::text
         )
     and not exists (
           select 1 from public.ai_usage x
            where x.user_id = u.id and x.day > ((now() - idle) at time zone 'utc')::date
         )
     and not exists (
           select 1 from public.ai_requests x
            where x.user_id = u.id and x.created_at > now() - idle
         );
$$;

revoke execute on function private.abandoned_anonymous_accounts(interval)
  from public, anon, authenticated;
