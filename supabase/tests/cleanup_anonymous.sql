-- Anonymous-account cleanup check (migrations 20261215120000_ai_device_limits_and_cleanup.sql,
-- 20261216120000_cleanup_anonymous_accounts_stricter.sql and 20261217120000_cooking_history.sql).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It always ends with
-- an exception, so everything rolls back. Read the result in the error.
--
-- Expected (07.12.2026): picked=empty; kept blocked=true; kept recipe=true; kept file=true;
-- kept cook=true; kept fresh=true; kept member=true; removed=1; short idle refused=true
do $$
declare
  empty_user uuid := gen_random_uuid();
  blocker uuid := gen_random_uuid();
  author uuid := gen_random_uuid();
  uploader uuid := gen_random_uuid();
  cook uuid := gen_random_uuid();
  fresh uuid := gen_random_uuid();
  member uuid := gen_random_uuid();
  old timestamptz := now() - interval '90 days';
  picked uuid[];
  removed int;
  refused boolean := false;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous, created_at, updated_at, last_sign_in_at)
  values (empty_user, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true, old, old, old),
         (blocker, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true, old, old, old),
         (author, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true, old, old, old),
         (uploader, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true, old, old, old),
         (cook, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true, old, old, old),
         (fresh, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true, now(), now(), now()),
         (member, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false, old, old, old);
  insert into public.blocks (blocker_id, blocked_id) values (blocker, member);
  insert into public.recipes (author_id, locale, servings, source, title, visibility)
  values (author, 'uk', 2, '{"type":"manual"}', 'Чернетка тест', 'private');
  insert into storage.objects (bucket_id, name) values ('avatars', uploader::text || '/avatar.jpg');
  insert into public.cooking_history (user_id, id, session_id, recipe_id, title, servings, cooked_at, elapsed_sec)
  values (cook, 's1:r1', 's1', 'r1', 'Борщ', 4, old, 3600);

  select array_agg(a) into picked
    from private.abandoned_anonymous_accounts(interval '60 days') a
   where a in (empty_user, blocker, author, uploader, cook, fresh, member);
  res := res || 'picked=' || case when picked = array[empty_user] then 'empty' else coalesce(picked::text, 'none') end || '; ';
  res := res || 'kept blocked=' || (not (blocker = any (picked)))::text || '; ';
  res := res || 'kept recipe=' || (not (author = any (picked)))::text || '; ';
  res := res || 'kept file=' || (not (uploader = any (picked)))::text || '; ';
  res := res || 'kept cook=' || (not (cook = any (picked)))::text || '; ';
  res := res || 'kept fresh=' || (not (fresh = any (picked)))::text || '; ';
  res := res || 'kept member=' || (not (member = any (picked)))::text || '; ';

  removed := private.cleanup_anonymous_accounts();
  res := res || 'removed=' || removed || '; ';

  begin
    perform private.cleanup_anonymous_accounts(interval '7 days');
  exception when sqlstate '22023' then
    refused := true;
  end;
  res := res || 'short idle refused=' || refused;

  raise exception 'RESULT: %', res;
end;
$$;
