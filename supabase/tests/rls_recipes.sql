-- Row level security check for the profile, recipe and book tables (plan 0.6 and 2.1).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It creates two
-- users and a base recipe, acts as each user in turn and always ends with an exception, so the
-- whole transaction rolls back and nothing stays in the database. Read the result in the error:
-- every «ALLOWED(bad)» or a count other than the one in the comment below is a hole.
--
-- Expected (06.12.2026): A profile rows=1; A updates own prefs rows=1; A sees own step=1;
-- A sees base=1; B profile rows (only own)=1; B updates A prefs rows=0; B sees A recipe=0;
-- B sees A steps=0; B sees base=1; every «B …» write into A's data or the base: denied;
-- B updates A/base rows=0; B saves base: ok; B collects base: ok; A sees B saved=0;
-- A sees B collections=0; A sees B collection items=0; A deletes base rows=0.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  ra uuid;
  base uuid;
  cb uuid;
  n int;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);
  insert into public.recipes (author_id, title, servings, locale, source)
  values (null, 'Base', 2, 'uk', '{"type":"api"}') returning id into base;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles;
  res := res || 'A profile rows=' || n || '; ';
  update public.user_preferences set burners = 3;
  get diagnostics n = row_count;
  res := res || 'A updates own prefs rows=' || n || '; ';
  insert into public.recipes (author_id, title, servings, locale, source)
  values (a, 'A', 2, 'uk', '{"type":"manual"}') returning id into ra;
  insert into public.recipe_tracks (recipe_id, id, position, kind, label) values (ra, 't1', 0, 'pot', 'Pot');
  insert into public.recipe_steps (recipe_id, id, position, track_id, title, text, process, attention, duration_sec, timer_label)
  values (ra, 'a-s1', 0, 't1', 'Boil', 'Boil water', 'boil', 'passive', 600, 'water');
  select count(*) into n from public.recipe_steps where recipe_id = ra;
  res := res || 'A sees own step=' || n || '; ';
  select count(*) into n from public.recipes where id = base;
  res := res || 'A sees base=' || n || '; ';

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles;
  res := res || 'B profile rows (only own)=' || n || '; ';
  update public.user_preferences set burners = 1 where user_id = a;
  get diagnostics n = row_count;
  res := res || 'B updates A prefs rows=' || n || '; ';
  select count(*) into n from public.recipes where id = ra;
  res := res || 'B sees A recipe=' || n || '; ';
  select count(*) into n from public.recipe_steps where recipe_id = ra;
  res := res || 'B sees A steps=' || n || '; ';
  select count(*) into n from public.recipes where id = base;
  res := res || 'B sees base=' || n || '; ';
  begin
    insert into public.recipe_tracks (recipe_id, id, position, kind, label) values (ra, 't2', 1, 'pan', 'Pan');
    res := res || 'B adds track to A: ALLOWED(bad); ';
  exception when insufficient_privilege then res := res || 'B adds track to A: denied; ';
  end;
  begin
    insert into public.recipes (author_id, title, servings, locale, source) values (a, 'fake', 2, 'uk', '{"type":"manual"}');
    res := res || 'B writes as A: ALLOWED(bad); ';
  exception when insufficient_privilege then res := res || 'B writes as A: denied; ';
  end;
  begin
    insert into public.recipes (author_id, title, servings, locale, source) values (null, 'fake base', 2, 'uk', '{"type":"api"}');
    res := res || 'B writes base: ALLOWED(bad); ';
  exception when insufficient_privilege then res := res || 'B writes base: denied; ';
  end;
  update public.recipes set title = 'hacked' where id in (ra, base);
  get diagnostics n = row_count;
  res := res || 'B updates A/base rows=' || n || '; ';
  begin
    insert into public.saved_recipes (user_id, recipe_id) values (b, ra);
    res := res || 'B saves A recipe: ALLOWED(bad); ';
  exception when insufficient_privilege then res := res || 'B saves A recipe: denied; ';
  end;
  insert into public.saved_recipes (user_id, recipe_id) values (b, base);
  res := res || 'B saves base: ok; ';
  insert into public.collections (user_id, name) values (b, 'Mine') returning id into cb;
  insert into public.collection_recipes (collection_id, recipe_id) values (cb, base);
  res := res || 'B collects base: ok; ';
  begin
    insert into public.collection_recipes (collection_id, recipe_id) values (cb, ra);
    res := res || 'B collects A recipe: ALLOWED(bad); ';
  exception when insufficient_privilege then res := res || 'B collects A recipe: denied; ';
  end;
  begin
    insert into public.notes (user_id, recipe_id, target_kind, text) values (a, base, 'recipe', 'x');
    res := res || 'B writes note as A: ALLOWED(bad); ';
  exception when insufficient_privilege then res := res || 'B writes note as A: denied; ';
  end;
  begin
    insert into public.products (id, department) values ('hack', 'x');
    res := res || 'B writes catalogue: ALLOWED(bad); ';
  exception when insufficient_privilege then res := res || 'B writes catalogue: denied; ';
  end;

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.saved_recipes;
  res := res || 'A sees B saved=' || n || '; ';
  select count(*) into n from public.collections;
  res := res || 'A sees B collections=' || n || '; ';
  select count(*) into n from public.collection_recipes;
  res := res || 'A sees B collection items=' || n || '; ';
  delete from public.recipes where id = base;
  get diagnostics n = row_count;
  res := res || 'A deletes base rows=' || n;

  reset role;
  raise exception 'RLS CHECK (rolled back): %', res;
end;
$$;
