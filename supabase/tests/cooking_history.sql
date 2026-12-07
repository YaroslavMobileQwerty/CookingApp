-- Row level security check for the cooking history (migration 20261217120000_cooking_history.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It creates two
-- users, acts as each in turn and always ends with an exception, so the whole transaction rolls
-- back. Read the result in the error: every «ALLOWED(bad)» or a count other than the one below is a
-- hole.
--
-- Expected (07.12.2026): A inserts own: ok; A owner filled=true; A sees own=1; A updates own rows=1;
-- B sees A=0; B updates A rows=0; B deletes A rows=0; B inserts as A: denied; B same id: ok;
-- A sees own after B=1; A deletes own rows=1
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  owner uuid;
  n int;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  -- The app never sends `user_id`: the server fills it in.
  insert into public.cooking_history (id, session_id, recipe_id, title, servings, cooked_at, elapsed_sec, field_clock)
  values ('s1:r1', 's1', 'r1', 'Борщ', 4, now(), 3600, '{"title": 1}')
  returning user_id into owner;
  res := res || 'A inserts own: ok; A owner filled=' || (owner = a)::text || '; ';
  select count(*) into n from public.cooking_history;
  res := res || 'A sees own=' || n || '; ';
  update public.cooking_history set rating = 5 where id = 's1:r1';
  get diagnostics n = row_count;
  res := res || 'A updates own rows=' || n || '; ';

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.cooking_history where user_id = a;
  res := res || 'B sees A=' || n || '; ';
  update public.cooking_history set rating = 1 where user_id = a;
  get diagnostics n = row_count;
  res := res || 'B updates A rows=' || n || '; ';
  delete from public.cooking_history where user_id = a;
  get diagnostics n = row_count;
  res := res || 'B deletes A rows=' || n || '; ';
  begin
    insert into public.cooking_history (user_id, id, session_id, recipe_id, title, servings, cooked_at, elapsed_sec)
    values (a, 's2:r1', 's2', 'r1', 'Чуже', 2, now(), 60);
    res := res || 'B inserts as A: ALLOWED(bad); ';
  exception when others then
    res := res || 'B inserts as A: denied; ';
  end;
  -- The key is unique per owner: the same entry id in another account is another row.
  insert into public.cooking_history (id, session_id, recipe_id, title, servings, cooked_at, elapsed_sec)
  values ('s1:r1', 's1', 'r1', 'Борщ', 2, now(), 60);
  res := res || 'B same id: ok; ';

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.cooking_history;
  res := res || 'A sees own after B=' || n || '; ';
  delete from public.cooking_history where id = 's1:r1';
  get diagnostics n = row_count;
  res := res || 'A deletes own rows=' || n;

  reset role;
  raise exception 'RESULT: %', res;
end;
$$;
