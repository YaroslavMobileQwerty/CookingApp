-- Daily AI limits check (plan 2.3, migration 20261206124000_ai_limits.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It creates a user,
-- walks the limit rules and always ends with an exception, so everything rolls back, the
-- `require_subscription` switch included. Read the result in the error.
--
-- Expected (06.12.2026): no subscription=subscription_required; expired=subscription_required;
-- first call allowed remaining=49; 50th call remaining=0; 51st=limit_reached; after release
-- allowed remaining=0; import bucket limit=20; first day limit=100; switch off without
-- subscription=allowed; unknown bucket: refused; app user consume: denied; app user release:
-- denied; app user reads usage: denied.
do $$
declare
  u uuid := gen_random_uuid();
  answer jsonb;
  i int;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);
  update public.ai_settings set require_subscription = true;

  answer := public.consume_ai_action(u, 'create');
  res := res || 'no subscription=' || (answer ->> 'reason') || '; ';

  insert into public.subscriptions (user_id, active_until, first_paid_at)
  values (u, now() - interval '1 hour', now() - interval '30 days');
  answer := public.consume_ai_action(u, 'create');
  res := res || 'expired=' || (answer ->> 'reason') || '; ';

  update public.subscriptions set active_until = now() + interval '7 days' where user_id = u;
  answer := public.consume_ai_action(u, 'create');
  res := res || 'first call ' || case when (answer ->> 'allowed')::boolean then 'allowed' else 'refused' end
    || ' remaining=' || (answer ->> 'remaining') || '; ';
  for i in 2..49 loop
    perform public.consume_ai_action(u, 'create');
  end loop;
  answer := public.consume_ai_action(u, 'create');
  res := res || '50th call remaining=' || (answer ->> 'remaining') || '; ';
  answer := public.consume_ai_action(u, 'create');
  res := res || '51st=' || coalesce(answer ->> 'reason', 'allowed(bad)') || '; ';

  perform public.release_ai_action(u, 'create');
  answer := public.consume_ai_action(u, 'create');
  res := res || 'after release ' || case when (answer ->> 'allowed')::boolean then 'allowed' else 'refused' end
    || ' remaining=' || (answer ->> 'remaining') || '; ';

  answer := public.consume_ai_action(u, 'import');
  res := res || 'import bucket limit=' || (answer ->> 'limit') || '; ';

  delete from public.ai_usage where user_id = u;
  update public.subscriptions set first_paid_at = now() - interval '2 hours' where user_id = u;
  answer := public.consume_ai_action(u, 'create');
  res := res || 'first day limit=' || (answer ->> 'limit') || '; ';

  delete from public.subscriptions where user_id = u;
  update public.ai_settings set require_subscription = false;
  answer := public.consume_ai_action(u, 'create');
  res := res || 'switch off without subscription=' || case when (answer ->> 'allowed')::boolean then 'allowed' else 'refused' end || '; ';

  begin
    perform public.consume_ai_action(u, 'video');
    res := res || 'unknown bucket: ALLOWED(bad); ';
  exception when others then
    res := res || 'unknown bucket: refused; ';
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    perform public.consume_ai_action(u, 'create');
    res := res || 'app user consume: ALLOWED(bad); ';
  exception when insufficient_privilege then
    res := res || 'app user consume: denied; ';
  end;
  begin
    perform public.release_ai_action(u, 'create');
    res := res || 'app user release: ALLOWED(bad); ';
  exception when insufficient_privilege then
    res := res || 'app user release: denied; ';
  end;
  begin
    perform count(*) from public.ai_usage;
    res := res || 'app user reads usage: ALLOWED(bad); ';
  exception when insufficient_privilege then
    res := res || 'app user reads usage: denied; ';
  end;
  reset role;

  raise exception 'RESULT: %', res;
end;
$$;
