-- Subscription events check (plan 3.4, migration 20261206150000_plan_limits_and_subscriptions.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It creates two
-- users, applies RevenueCat events through the functions the `revenuecat` webhook calls, and
-- always ends with an exception, so everything rolls back. Read the result in the error.
--
-- Expected (06.12.2026): purchase=active first_paid=set; renewal=later end, first_paid kept;
-- old renewal=end kept; expire=inactive; ai after expire=subscription_required;
-- transfer: to=active from=inactive; bad kind: refused; limits=2/10/1.
do $$
declare
  u uuid := gen_random_uuid();
  v uuid := gen_random_uuid();
  sub public.subscriptions;
  first_paid timestamptz;
  answer jsonb;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values
    (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true),
    (v, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);
  update public.ai_settings set require_subscription = true;

  perform public.record_subscription_event(u, 'extend', now() + interval '7 days', now());
  select * into sub from public.subscriptions where user_id = u;
  first_paid := sub.first_paid_at;
  res := res || 'purchase=' || case when sub.active_until > now() then 'active' else 'inactive' end
    || ' first_paid=' || case when first_paid is not null then 'set' else 'missing' end || '; ';

  perform public.record_subscription_event(
    u, 'extend', now() + interval '14 days', now() + interval '7 days');
  select * into sub from public.subscriptions where user_id = u;
  res := res || 'renewal=' || case when sub.active_until > now() + interval '13 days'
    then 'later end' else 'wrong end' end
    || case when sub.first_paid_at = first_paid then ', first_paid kept' else ', first_paid moved' end
    || '; ';

  perform public.record_subscription_event(u, 'extend', now() + interval '7 days', now());
  select * into sub from public.subscriptions where user_id = u;
  res := res || 'old renewal=' || case when sub.active_until > now() + interval '13 days'
    then 'end kept' else 'end shortened' end || '; ';

  perform public.record_subscription_event(u, 'expire', now() - interval '1 minute', null);
  select * into sub from public.subscriptions where user_id = u;
  res := res || 'expire=' || case when sub.active_until > now() then 'active' else 'inactive' end
    || '; ';
  answer := public.consume_ai_action(u, 'create');
  res := res || 'ai after expire=' || coalesce(answer ->> 'reason', 'allowed') || '; ';

  perform public.record_subscription_event(u, 'extend', now() + interval '7 days', now());
  perform public.transfer_subscription(u, v);
  res := res || 'transfer: to=' || (select case when active_until > now() then 'active'
    else 'inactive' end from public.subscriptions where user_id = v)
    || ' from=' || (select case when active_until > now() then 'active' else 'inactive' end
    from public.subscriptions where user_id = u) || '; ';

  begin
    perform public.record_subscription_event(u, 'pause', now(), null);
    res := res || 'bad kind: accepted; ';
  exception when others then
    res := res || 'bad kind: refused; ';
  end;

  res := res || 'limits=' || (select free_cookings || '/' || book_recipes || '/' || shopping_recipes
    from public.plan_limits);

  raise exception 'RESULT: %', res;
end;
$$;
