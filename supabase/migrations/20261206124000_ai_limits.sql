-- Daily AI limits on the server (docs/10-implementation-plan.md, 2.3; numbers from
-- docs/05-open-questions.md, question 6). The numbers live in a table, so they change without an
-- app update. Only the `ai` edge function touches these tables, through the service role: the
-- app never reads or writes them, so a user cannot reset their own counter.

-- Two buckets: `import` covers import by link and product photos; `create` covers generation,
-- laying out on tracks and translation. `first_day_daily` applies during the first 24 hours after
-- the first payment.
create table public.ai_limits (
  bucket text primary key check (bucket in ('import', 'create')),
  daily integer not null check (daily >= 0),
  first_day_daily integer not null check (first_day_daily >= 0)
);

insert into public.ai_limits (bucket, daily, first_day_daily)
values ('import', 20, 40), ('create', 50, 100);

-- One row of switches. `require_subscription` is off only on the development project, where
-- RevenueCat does not yet write subscriptions (plan 3.4).
create table public.ai_settings (
  id boolean primary key default true check (id),
  require_subscription boolean not null default true
);

insert into public.ai_settings default values;

-- Written by the RevenueCat webhook (plan 3.4) with the service role.
create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  active_until timestamptz,
  first_paid_at timestamptz,
  updated_at timestamptz not null default now()
);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- Actions used per user, per UTC day, per bucket.
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  bucket text not null references public.ai_limits (bucket),
  used integer not null default 0 check (used >= 0),
  primary key (user_id, day, bucket)
);

create index ai_usage_bucket_idx on public.ai_usage (bucket);

alter table public.ai_limits enable row level security;
alter table public.ai_settings enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_usage enable row level security;

revoke all on public.ai_limits, public.ai_settings, public.subscriptions, public.ai_usage
  from anon, authenticated;
grant select, insert, update, delete
  on public.ai_limits, public.ai_settings, public.subscriptions, public.ai_usage
  to service_role;

-- Takes one action from the user's bucket for today. Returns
-- {"allowed": true, "limit": n, "remaining": n} or {"allowed": false, "reason": "...", "limit": n}
-- with reason `subscription_required` or `limit_reached`.
create function public.consume_ai_action(target_user uuid, target_bucket text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  settings public.ai_settings;
  rule public.ai_limits;
  sub public.subscriptions;
  today date := (now() at time zone 'utc')::date;
  day_limit integer;
  used_now integer;
begin
  select * into rule from public.ai_limits where bucket = target_bucket;
  if not found then
    raise exception 'unknown AI bucket %', target_bucket using errcode = '22023';
  end if;
  select * into settings from public.ai_settings;
  select * into sub from public.subscriptions where user_id = target_user;

  if coalesce(settings.require_subscription, true)
     and (sub.active_until is null or sub.active_until < now()) then
    return jsonb_build_object('allowed', false, 'reason', 'subscription_required');
  end if;

  day_limit := case
    when sub.first_paid_at is not null and now() < sub.first_paid_at + interval '1 day'
      then rule.first_day_daily
    else rule.daily
  end;

  if day_limit > 0 then
    insert into public.ai_usage as usage (user_id, day, bucket, used)
    values (target_user, today, target_bucket, 1)
    on conflict (user_id, day, bucket) do update
      set used = usage.used + 1
      where usage.used < day_limit
    returning usage.used into used_now;
  end if;

  if used_now is null then
    return jsonb_build_object('allowed', false, 'reason', 'limit_reached', 'limit', day_limit);
  end if;
  return jsonb_build_object('allowed', true, 'limit', day_limit, 'remaining', day_limit - used_now);
end;
$$;

-- Gives the action back when the call failed on our side (the model did not answer or answered
-- outside the schema), so the user is not charged for it.
create function public.release_ai_action(target_user uuid, target_bucket text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage
     set used = greatest(used - 1, 0)
   where user_id = target_user
     and day = (now() at time zone 'utc')::date
     and bucket = target_bucket;
$$;

revoke execute on function public.consume_ai_action(uuid, text) from public, anon, authenticated;
revoke execute on function public.release_ai_action(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_ai_action(uuid, text) to service_role;
grant execute on function public.release_ai_action(uuid, text) to service_role;
