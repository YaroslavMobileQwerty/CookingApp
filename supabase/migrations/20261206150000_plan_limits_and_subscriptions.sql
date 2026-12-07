-- The free plan's limits and the subscription written by RevenueCat (plan 3.4,
-- docs/06-interactions/J-system.md, J1; numbers from docs/05-open-questions.md, question 6).

-- One row: the free plan's numbers, read by the app at start, so they change without an update.
-- Anyone signed in (anonymous accounts included) may read them; only the service role writes.
create table public.plan_limits (
  id boolean primary key default true check (id),
  free_cookings integer not null check (free_cookings >= 0),
  book_recipes integer not null check (book_recipes >= 0),
  shopping_recipes integer not null check (shopping_recipes >= 0),
  updated_at timestamptz not null default now()
);

insert into public.plan_limits (free_cookings, book_recipes, shopping_recipes) values (2, 10, 1);

create trigger plan_limits_set_updated_at
  before update on public.plan_limits
  for each row execute function public.set_updated_at();

alter table public.plan_limits enable row level security;

create policy "plan limits are readable by signed-in users"
  on public.plan_limits for select to authenticated using (true);

revoke all on public.plan_limits from anon, authenticated;
grant select on public.plan_limits to authenticated;
grant select, insert, update, delete on public.plan_limits to service_role;

-- Applies one RevenueCat event to `subscriptions` (the `revenuecat` edge function, service role).
-- `extend`: a purchase, renewal or restore — the subscription runs until the later of the stored
-- and the new end. `expire`: it ended at `until`. The first payment is kept once set, for the
-- doubled AI limits of the first day.
create function public.record_subscription_event(
  target_user uuid,
  kind text,
  until timestamptz,
  paid_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if kind not in ('extend', 'expire') then
    raise exception 'unknown subscription event kind %', kind using errcode = '22023';
  end if;
  insert into public.subscriptions as sub (user_id, active_until, first_paid_at)
  values (target_user, until, case when kind = 'extend' then paid_at end)
  on conflict (user_id) do update
    set active_until = case
          when kind = 'expire' then excluded.active_until
          else greatest(sub.active_until, excluded.active_until)
        end,
        first_paid_at = coalesce(sub.first_paid_at, excluded.first_paid_at);
end;
$$;

-- RevenueCat moved the purchases of one app user to another («Відновити покупки» on a new
-- install with a new anonymous account): the subscription moves with them.
create function public.transfer_subscription(from_user uuid, to_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  moved public.subscriptions;
begin
  select * into moved from public.subscriptions where user_id = from_user;
  if not found or from_user = to_user then
    return;
  end if;
  insert into public.subscriptions as sub (user_id, active_until, first_paid_at)
  values (to_user, moved.active_until, moved.first_paid_at)
  on conflict (user_id) do update
    set active_until = greatest(sub.active_until, excluded.active_until),
        first_paid_at = coalesce(sub.first_paid_at, excluded.first_paid_at);
  update public.subscriptions
     set active_until = least(active_until, now())
   where user_id = from_user;
end;
$$;

revoke execute on function public.record_subscription_event(uuid, text, timestamptz, timestamptz)
  from public, anon, authenticated;
revoke execute on function public.transfer_subscription(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.record_subscription_event(uuid, text, timestamptz, timestamptz)
  to service_role;
grant execute on function public.transfer_subscription(uuid, uuid) to service_role;
