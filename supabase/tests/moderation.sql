-- Moderation check (plan 4.1, migration 20261207120000_moderation.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It creates two
-- users, acts as each in turn and always ends with an exception, so everything rolls back. Read
-- the result in the error.
--
-- Expected (07.12.2026): insert approved→pending; approved by check; edit→pending;
-- parts→pending; stale verdict ignored=pending; A sets approved itself=pending;
-- B reports: ok, author=A; second report replaces=1 row, reason=other; other without comment:
-- refused; B reads reports=1; B writes reports table: denied; B blocks A: ok;
-- queue for authenticated: denied; resolve for authenticated: denied; A reads B's report=0;
-- A sees blocked between=true; A reads B's blocks=0; queue rows=1; hide: closed=1 status=hidden;
-- A edits hidden=hidden; check on hidden=hidden.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  ra uuid;
  seen timestamptz;
  status text;
  n int;
  flag boolean;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);

  -- A writes a recipe and tries to approve it.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.recipes (author_id, title, servings, locale, source, moderation)
  values (a, 'A', 2, 'uk', '{"type":"manual"}', 'approved') returning id into ra;
  select moderation into status from public.recipes where id = ra;
  res := res || 'insert approved→' || status || '; ';
  reset role;

  -- The AI check approves what it saw.
  select updated_at into seen from public.recipes where id = ra;
  status := public.set_recipe_moderation(ra, 'approved', seen);
  res := res || status || ' by check; ';

  set local role authenticated;
  update public.recipes set title = 'A edited' where id = ra;
  select moderation into status from public.recipes where id = ra;
  res := res || 'edit→' || status || '; ';
  reset role;

  select updated_at into seen from public.recipes where id = ra;
  perform public.set_recipe_moderation(ra, 'approved', seen);
  set local role authenticated;
  perform public.replace_recipe_parts(ra, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb);
  select moderation into status from public.recipes where id = ra;
  res := res || 'parts→' || status || '; ';
  reset role;

  -- A verdict on text that changed since the check read it is dropped.
  status := public.set_recipe_moderation(ra, 'approved', seen - interval '1 hour');
  res := res || 'stale verdict ignored=' || status || '; ';

  set local role authenticated;
  update public.recipes set moderation = 'approved' where id = ra;
  select moderation into status from public.recipes where id = ra;
  res := res || 'A sets approved itself=' || status || '; ';
  reset role;

  -- B reports A's recipe, twice.
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.submit_report('recipe', ra, null, 'spam', '');
  res := res || 'B reports: ok, author=' || case when (select target_user_id from public.reports
    where target_id = ra) = a then 'A' else 'wrong' end || '; ';
  perform public.submit_report('recipe', ra, null, 'other', 'copied from a blog');
  select count(*) into n from public.reports where target_id = ra;
  res := res || 'second report replaces=' || n || ' row, reason='
    || (select reason from public.reports where target_id = ra) || '; ';
  begin
    perform public.submit_report('recipe', ra, null, 'other', '  ');
    res := res || 'other without comment: ACCEPTED(bad); ';
  exception when others then
    res := res || 'other without comment: refused; ';
  end;
  select count(*) into n from public.reports;
  res := res || 'B reads reports=' || n || '; ';
  begin
    insert into public.reports (reporter_id, target_kind, target_id, reason)
    values (b, 'recipe', gen_random_uuid(), 'spam');
    res := res || 'B writes reports table: ALLOWED(bad); ';
  exception when insufficient_privilege then
    res := res || 'B writes reports table: denied; ';
  end;
  insert into public.blocks (blocker_id, blocked_id) values (b, a);
  res := res || 'B blocks A: ok; ';
  begin
    perform 1 from public.moderation_queue;
    res := res || 'queue for authenticated: ALLOWED(bad); ';
  exception when insufficient_privilege then
    res := res || 'queue for authenticated: denied; ';
  end;
  begin
    perform public.resolve_reports('recipe', ra, 'dismiss');
    res := res || 'resolve for authenticated: ALLOWED(bad); ';
  exception when insufficient_privilege then
    res := res || 'resolve for authenticated: denied; ';
  end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.reports;
  res := res || 'A reads B''s report=' || n || '; ';
  flag := private.is_blocked_between(b);
  res := res || 'A sees blocked between=' || flag || '; ';
  select count(*) into n from public.blocks;
  res := res || 'A reads B''s blocks=' || n || '; ';
  reset role;

  -- The person in the queue takes it down.
  select count(*) into n from public.moderation_queue where target_id = ra;
  res := res || 'queue rows=' || n || '; ';
  n := public.resolve_reports('recipe', ra, 'hide');
  select moderation into status from public.recipes where id = ra;
  res := res || 'hide: closed=' || n || ' status=' || status || '; ';

  set local role authenticated;
  update public.recipes set title = 'A again' where id = ra;
  select moderation into status from public.recipes where id = ra;
  res := res || 'A edits hidden=' || status || '; ';
  reset role;

  select updated_at into seen from public.recipes where id = ra;
  status := public.set_recipe_moderation(ra, 'approved', seen);
  res := res || 'check on hidden=' || status || '; ';

  raise exception 'RESULT: %', res;
end;
$$;
