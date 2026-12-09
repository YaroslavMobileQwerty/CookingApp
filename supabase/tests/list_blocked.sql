-- «Заблоковані» check (migration 20261219120000_list_blocked_reported_recipe.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It always ends with
-- an exception, so everything rolls back. Read the result in the error.
--
-- Expected (09.12.2026): from report=Борщ тест-скарга; plain block=null; report after block=null;
-- someone else's report=0;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  d uuid := gen_random_uuid();
  e uuid := gen_random_uuid();
  recipe_b uuid;
  recipe_d uuid;
  t text;
  n int;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (e, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false);
  insert into public.recipes (author_id, locale, servings, source, title, visibility, moderation)
  values (b, 'uk', 2, '{"type":"manual"}', 'Борщ тест-скарга', 'public', 'approved')
  returning id into recipe_b;
  insert into public.recipes (author_id, locale, servings, source, title, visibility, moderation)
  values (d, 'uk', 2, '{"type":"manual"}', 'Борщ тест-пізніше', 'public', 'approved')
  returning id into recipe_d;

  -- a reports b's recipe, then blocks b; blocks c without a report; blocks d, then reports d's
  -- recipe. e reports b's recipe too: a must not see e's report.
  insert into public.reports (reporter_id, target_kind, target_id, target_user_id, reason, created_at)
  values (a, 'recipe', recipe_b, b, 'spam', now() - interval '1 minute'),
         (e, 'recipe', recipe_b, b, 'spam', now() - interval '1 minute');
  insert into public.blocks (blocker_id, blocked_id) values (a, b), (a, c), (a, d);
  insert into public.reports (reporter_id, target_kind, target_id, target_user_id, reason, created_at)
  values (a, 'recipe', recipe_d, d, 'spam', now() + interval '1 minute');

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select reported_recipe_title into t from public.list_blocked() where id = b;
  res := res || 'from report=' || coalesce(t, 'null') || '; ';
  select reported_recipe_title into t from public.list_blocked() where id = c;
  res := res || 'plain block=' || coalesce(t, 'null') || '; ';
  select reported_recipe_title into t from public.list_blocked() where id = d;
  res := res || 'report after block=' || coalesce(t, 'null') || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', e, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.list_blocked();
  res := res || 'someone else''s report=' || n || '; ';
  reset role;
  raise exception 'RESULT: %', res;
end;
$$;
