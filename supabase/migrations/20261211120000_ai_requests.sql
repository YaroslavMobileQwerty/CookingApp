-- E6 «Скасувати — спроба не списується» (docs/06-interactions/E-create.md; decided 06.12.2026,
-- Т61): a cancelled generation gives its action back even when the request already reached the
-- server. Each generation carries an id the app makes; the cancel names that id.
--
-- A cancel that arrives before its generation leaves a row first, so the generation does not run
-- at all. Refunds are capped per day, so cancelling cannot be used to get answers for free.

create table public.ai_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  bucket text not null references public.ai_limits (bucket),
  day date not null,
  -- consumed: the action was taken; refunded: given back after a cancel;
  -- cancelled: the cancel came first and nothing was taken.
  state text not null check (state in ('consumed', 'refunded', 'cancelled')),
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

create index ai_requests_day_idx on public.ai_requests (user_id, day, state);

alter table public.ai_requests enable row level security;
revoke all on public.ai_requests from anon, authenticated;
grant select, insert, update, delete on public.ai_requests to service_role;

alter table public.ai_settings
  add column refunds_per_day integer not null default 3 check (refunds_per_day >= 0);

-- Like `consume_ai_action`, for a request with an id. Answers {"allowed": false, "reason":
-- "cancelled"} when the app has cancelled it already.
create function public.consume_ai_request(
  target_user uuid,
  target_bucket text,
  target_request uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  answer jsonb;
  today date := (now() at time zone 'utc')::date;
begin
  if exists (
    select 1 from public.ai_requests
     where user_id = target_user and request_id = target_request
  ) then
    return jsonb_build_object('allowed', false, 'reason', 'cancelled');
  end if;

  answer := public.consume_ai_action(target_user, target_bucket);
  if not coalesce((answer ->> 'allowed')::boolean, false) then
    return answer;
  end if;

  insert into public.ai_requests (user_id, request_id, bucket, day, state)
  values (target_user, target_request, target_bucket, today, 'consumed')
  on conflict (user_id, request_id) do nothing;
  if not found then
    -- The cancel landed between the check and the insert.
    perform public.release_ai_action(target_user, target_bucket);
    return jsonb_build_object('allowed', false, 'reason', 'cancelled');
  end if;
  return answer;
end;
$$;

-- The app's «Скасувати». Returns {"refunded": true} when the action came back, otherwise
-- {"refunded": false, "reason": ...}: not_started (nothing was taken, and the generation will not
-- run), already, other_day, refund_limit.
create function public.refund_ai_request(target_user uuid, target_request uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  request public.ai_requests;
  today date := (now() at time zone 'utc')::date;
  cap integer;
  used integer;
begin
  select * into request from public.ai_requests
   where user_id = target_user and request_id = target_request
   for update;

  if not found then
    insert into public.ai_requests (user_id, request_id, bucket, day, state)
    values (target_user, target_request, 'create', today, 'cancelled')
    on conflict (user_id, request_id) do nothing;
    if found then
      return jsonb_build_object('refunded', false, 'reason', 'not_started');
    end if;
    select * into request from public.ai_requests
     where user_id = target_user and request_id = target_request
     for update;
  end if;

  if request.state <> 'consumed' then
    return jsonb_build_object('refunded', false, 'reason', 'already');
  end if;
  if request.day <> today then
    return jsonb_build_object('refunded', false, 'reason', 'other_day');
  end if;

  select refunds_per_day into cap from public.ai_settings;
  select count(*) into used from public.ai_requests
   where user_id = target_user and day = today and state = 'refunded';
  if used >= coalesce(cap, 0) then
    return jsonb_build_object('refunded', false, 'reason', 'refund_limit');
  end if;

  update public.ai_requests set state = 'refunded'
   where user_id = target_user and request_id = target_request;
  perform public.release_ai_action(target_user, request.bucket);
  return jsonb_build_object('refunded', true);
end;
$$;

revoke execute on function public.consume_ai_request(uuid, text, uuid)
  from public, anon, authenticated;
revoke execute on function public.refund_ai_request(uuid, uuid) from public, anon, authenticated;
grant execute on function public.consume_ai_request(uuid, text, uuid) to service_role;
grant execute on function public.refund_ai_request(uuid, uuid) to service_role;

-- D1 «Перекласти» (decided 06.12.2026, Т62): the translation of a recipe on the server is written
-- by the `ai` function with the service role and read by every reader of the recipe, through the
-- existing read policy of `recipe_translations`.
