-- Publishing and search check (plan 4.2, migrations 20261208120000_community_read.sql and
-- 20261208121000_search_without.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It creates three
-- users, acts as each in turn and always ends with an exception, so everything rolls back. Read
-- the result in the error.
--
-- Expected (06.12.2026): B sees pending=0; B sees approved=1; search title=1; search ingredient=1;
-- search product name=1; search en translation=1 title=Pancakes translated=true; search empty with
-- maxSec 600=0; maxSec 1800=1; equipment pan=1; equipment oven=0; without egg=0; without optional
-- dill=1; dishTypes breakfast=1; diets vegetarian+breakfast=0; without tag breakfast=0;
-- without word dill=0; no oven=1; page 1=0; author name=Anna;
-- B reads A's profile=1; B reads C's profile=0; B reads parts=1; private=0; A blocks B: B sees=0,
-- B searches=0; deleted=0; suggest «млин»=1.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  ra uuid;
  seen timestamptz;
  n int;
  t text;
  flag boolean;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true),
         (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);
  update public.profiles set display_name = 'Anna' where id = a;
  insert into public.products (id, department) values ('test-egg', 'dairy'), ('test-dill', 'greens')
    on conflict do nothing;
  insert into public.product_names (product_id, locale, name, aliases)
  values ('test-egg', 'uk', 'Яйце куряче', '{яйця}')
    on conflict do nothing;

  -- A publishes pancakes: a pan, 20 minutes, eggs and optional dill.
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.recipes (author_id, title, servings, locale, source, tags, total_sec,
    parallel_timers, main_process)
  values (a, 'Млинці тестові', 2, 'uk', '{"type":"manual"}', '{breakfast}', 1200, 1, 'pan')
  returning id into ra;
  perform public.replace_recipe_parts(ra,
    '[{"id":"t1","position":0,"kind":"pan","label":"Сковорідка"}]'::jsonb,
    '[{"id":"i1","position":0,"product_id":"test-egg","name":"Яйця","amount":2,"unit":"pcs"},
      {"id":"i2","position":1,"product_id":"test-dill","name":"Кріп","amount":null,"unit":"pinch","optional":true}]'::jsonb,
    ('[{"id":"' || ra || '-s1","position":0,"track_id":"t1","title":"Смажити","text":"",
       "process":"fry","duration_sec":600,"timer_label":"млинці","attention":"passive"}]')::jsonb);
  insert into public.recipe_translations (recipe_id, locale, content)
  values (ra, 'en', '{"title":"Pancakes"}');
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.recipes where id = ra;
  res := res || 'B sees pending=' || n || '; ';
  reset role;

  select updated_at into seen from public.recipes where id = ra;
  perform public.set_recipe_moderation(ra, 'approved', seen);

  set local role authenticated;
  select count(*) into n from public.recipes where id = ra;
  res := res || 'B sees approved=' || n || '; ';
  select count(*) into n from public.search_recipes('ТЕСТОВІ', 'uk') s where s.id = ra;
  res := res || 'search title=' || n || '; ';
  select count(*) into n from public.search_recipes('яйця', 'uk') s where s.id = ra;
  res := res || 'search ingredient=' || n || '; ';
  select count(*) into n from public.search_recipes('куряче', 'uk') s where s.id = ra;
  res := res || 'search product name=' || n || '; ';
  select count(*), max(s.title), bool_and(s.is_translated) into n, t, flag
    from public.search_recipes('pancak', 'en') s where s.id = ra;
  res := res || 'search en translation=' || n || ' title=' || coalesce(t, '-')
    || ' translated=' || coalesce(flag::text, '-') || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"maxSec":600}') s where s.id = ra;
  res := res || 'search empty with maxSec 600=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"maxSec":1800}') s where s.id = ra;
  res := res || 'maxSec 1800=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"equipment":["pan"]}') s where s.id = ra;
  res := res || 'equipment pan=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"equipment":["oven"]}') s where s.id = ra;
  res := res || 'equipment oven=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"withoutProducts":["test-egg"]}') s where s.id = ra;
  res := res || 'without egg=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"withoutProducts":["test-dill"]}') s where s.id = ra;
  res := res || 'without optional dill=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"dishTypes":["breakfast","soup"]}') s where s.id = ra;
  res := res || 'dishTypes breakfast=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"diets":["vegetarian","breakfast"]}') s where s.id = ra;
  res := res || 'diets vegetarian+breakfast=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"withoutTags":["breakfast"]}') s where s.id = ra;
  res := res || 'without tag breakfast=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"withoutWords":[" Кріп "]}') s where s.id = ra;
  res := res || 'without word dill=' || n || '; ';
  select count(*) into n from public.search_recipes('', 'uk', '{"noOven":true}') s where s.id = ra;
  res := res || 'no oven=' || n || '; ';
  select count(*) into n from public.search_recipes('тестові', 'uk', '{}', 1) s where s.id = ra;
  res := res || 'page 1=' || n || '; ';
  select max(s.author_name) into t from public.search_recipes('тестові', 'uk') s where s.id = ra;
  res := res || 'author name=' || coalesce(t, '-') || '; ';
  select count(*) into n from public.profiles where id = a;
  res := res || 'B reads A''s profile=' || n || '; ';
  select count(*) into n from public.profiles where id = c;
  res := res || 'B reads C''s profile=' || n || '; ';
  select count(*) into n from public.recipe_steps where recipe_id = ra;
  res := res || 'B reads parts=' || n || '; ';
  reset role;

  -- Private, then blocked, then deleted.
  update public.recipes set visibility = 'private' where id = ra;
  set local role authenticated;
  select count(*) into n from public.recipes where id = ra;
  res := res || 'private=' || n || '; ';
  reset role;
  update public.recipes set visibility = 'public' where id = ra;

  insert into public.blocks (blocker_id, blocked_id) values (a, b);
  set local role authenticated;
  select count(*) into n from public.recipes where id = ra;
  res := res || 'A blocks B: B sees=' || n || ', ';
  select count(*) into n from public.search_recipes('тестові', 'uk') s where s.id = ra;
  res := res || 'B searches=' || n || '; ';
  reset role;
  delete from public.blocks where blocker_id = a;

  update public.recipes set deleted_at = now() where id = ra;
  set local role authenticated;
  select count(*) into n from public.recipes where id = ra;
  res := res || 'deleted=' || n || '; ';
  reset role;
  update public.recipes set deleted_at = null where id = ra;

  set local role authenticated;
  select count(*) into n from public.suggest_recipe_titles('млин', 'uk') s where s.title = 'Млинці тестові';
  res := res || 'suggest «млин»=' || n || '; ';
  reset role;

  raise exception 'RESULT: %', res;
end;
$$;
