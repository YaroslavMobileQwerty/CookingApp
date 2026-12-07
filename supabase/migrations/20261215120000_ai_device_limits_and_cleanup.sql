-- Plan 5.5 · Захист AI-функцій (docs/02-architecture.md, «AI-функції на сервері»).
--
-- 1. A daily AI counter per installation, next to the one per account. The app sends a random id
--    it keeps on the device (`x-install-id`); the `ai` function spends from both. The id is the
--    app's word, so this is a coarse brake against one device cycling through accounts, not a
--    security boundary: app attestation is an open owner question.
-- 2. A nightly job that deletes abandoned anonymous accounts: anonymous, no sign of life for 60
--    days, and nothing worth keeping on the server.

-- 1 · Per device -------------------------------------------------------------------------------

-- Null turns the device limit off for a bucket. The starting numbers are each bucket's first-day
-- limit (40 and 100): one device never gets more than one subscriber's best day.
alter table public.ai_limits
  add column device_daily integer check (device_daily is null or device_daily >= 0);

update public.ai_limits set device_daily = first_day_daily;

create table public.ai_device_usage (
  install_id uuid not null,
  day date not null,
  bucket text not null references public.ai_limits (bucket),
  used integer not null default 0 check (used >= 0),
  primary key (install_id, day, bucket)
);

alter table public.ai_device_usage enable row level security;
revoke all on public.ai_device_usage from anon, authenticated;
grant select, insert, update, delete on public.ai_device_usage to service_role;

-- Takes one action from the installation's bucket for today (UTC). Returns {"allowed": true} or
-- {"allowed": false, "limit": n}.
create function public.consume_ai_device(target_install uuid, target_bucket text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  day_limit integer;
  used_now integer;
begin
  select device_daily into day_limit from public.ai_limits where bucket = target_bucket;
  if not found then
    raise exception 'unknown AI bucket %', target_bucket using errcode = '22023';
  end if;
  if day_limit is null then
    return jsonb_build_object('allowed', true);
  end if;

  if day_limit > 0 then
    insert into public.ai_device_usage as usage (install_id, day, bucket, used)
    values (target_install, (now() at time zone 'utc')::date, target_bucket, 1)
    on conflict (install_id, day, bucket) do update
      set used = usage.used + 1
      where usage.used < day_limit
    returning usage.used into used_now;
  end if;

  if used_now is null then
    return jsonb_build_object('allowed', false, 'limit', day_limit);
  end if;
  return jsonb_build_object('allowed', true);
end;
$$;

-- Gives the action back when the account refused or the call failed on our side.
create function public.release_ai_device(target_install uuid, target_bucket text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_device_usage
     set used = greatest(used - 1, 0)
   where install_id = target_install
     and day = (now() at time zone 'utc')::date
     and bucket = target_bucket;
$$;

revoke execute on function public.consume_ai_device(uuid, text) from public, anon, authenticated;
revoke execute on function public.release_ai_device(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_ai_device(uuid, text) to service_role;
grant execute on function public.release_ai_device(uuid, text) to service_role;

-- 2 · Abandoned anonymous accounts --------------------------------------------------------------

-- The anonymous accounts that may go: no sign-in, token refresh or account change for `idle`, no
-- AI use in that time, and nothing of their own on the server (a recipe, a saved recipe, a note, a
-- collection, a shopping item, a comment, a cooked photo) and no subscription ever recorded.
-- Tastes and the profile row alone are not worth keeping: every account has them.
create function private.abandoned_anonymous_accounts(idle interval)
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
     and not exists (select 1 from public.subscriptions x where x.user_id = u.id)
     and not exists (select 1 from public.comments x where x.author_id = u.id)
     and not exists (select 1 from public.cooked_photos x where x.author_id = u.id)
     and not exists (
           select 1 from public.ai_usage x
            where x.user_id = u.id and x.day > ((now() - idle) at time zone 'utc')::date
         );
$$;

-- Deletes up to `batch` of them; everything they own goes with them (`on delete cascade`).
-- Returns how many went.
create function private.cleanup_anonymous_accounts(
  idle interval default interval '60 days',
  batch integer default 500
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  if idle < interval '30 days' then
    raise exception 'refusing to remove accounts idle for less than 30 days' using errcode = '22023';
  end if;
  -- Named explicitly: a bare `select id` from a set of uuids would mean the outer `auth.users.id`.
  delete from auth.users
   where id in (
     select abandoned.id
       from private.abandoned_anonymous_accounts(idle) as abandoned(id)
      limit batch
   );
  get diagnostics removed = row_count;
  return removed;
end;
$$;

-- The device counters are only needed for today; a week is kept for looking into abuse.
create function private.cleanup_ai_device_usage()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  delete from public.ai_device_usage
   where day < (now() at time zone 'utc')::date - 7;
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke execute on function private.abandoned_anonymous_accounts(interval)
  from public, anon, authenticated;
revoke execute on function private.cleanup_anonymous_accounts(interval, integer)
  from public, anon, authenticated;
revoke execute on function private.cleanup_ai_device_usage() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;

-- Nightly, at a quiet hour (UTC). `cron.schedule` with a name replaces a job of that name.
select cron.schedule(
  'cleanup-anonymous-accounts',
  '17 3 * * *',
  $$select private.cleanup_anonymous_accounts()$$
);
select cron.schedule(
  'cleanup-ai-device-usage',
  '27 3 * * *',
  $$select private.cleanup_ai_device_usage()$$
);
