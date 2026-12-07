-- People extras check (plan 4.3, migration 20261209122000_people_extras.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It always ends with
-- an exception, so everything rolls back. Read the result in the error.
--
-- Expected (06.12.2026): friends=1; all=2; all after block=1; blocked listed=1; after unblock=0;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  n int;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false);
  update public.profiles set display_name = 'Bohdan Test' where id = b;
  update public.profiles set display_name = 'Chrystia Test' where id = c;
  insert into public.recipes (author_id, locale, servings, source, title, visibility, moderation)
  values (b, 'uk', 2, '{"type":"manual"}', 'Зупа тест-друг', 'public', 'approved'),
         (c, 'uk', 2, '{"type":"manual"}', 'Зупа тест-чужа', 'public', 'approved');
  insert into public.friend_requests (from_id, to_id, status) values (a, b, 'accepted');

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.search_recipes('зупа тест', 'uk', '{"friendsOnly": true}');
  res := res || 'friends=' || n || '; ';
  select count(*) into n from public.search_recipes('зупа тест', 'uk', '{}');
  res := res || 'all=' || n || '; ';
  insert into public.blocks (blocker_id, blocked_id) values (a, c);
  select count(*) into n from public.search_recipes('зупа тест', 'uk', '{}');
  res := res || 'all after block=' || n || '; ';
  select count(*) into n from public.list_blocked() where display_name = 'Chrystia Test';
  res := res || 'blocked listed=' || n || '; ';
  delete from public.blocks where blocked_id = c;
  select count(*) into n from public.list_blocked();
  res := res || 'after unblock=' || n || '; ';
  reset role;
  raise exception 'RESULT: %', res;
end;
$$;
