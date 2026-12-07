-- People check (plan 4.3, migration 20261209120000_people.sql).
--
-- Also covers 20261209121000_push_locale.sql (the token keeps its language).
--
-- Run it as the database owner (SQL editor, or the Supabase MCP `execute_sql`). It creates four
-- users, acts as each in turn and always ends with an exception, so everything rolls back. Read
-- the result in the error.
--
-- Expected (06.12.2026): guest send=denied; B sees A=1; B sees nameless D=0; search «ann»=1;
-- search «a»=0; A→B=sent; B relation=received; B notified=1; A cancels: B notified=0;
-- A→B again=sent; B accepts=friends; A relation=friends; A friends=1; B profile friends=1;
-- C reads A-B row=0; B reads A's notifications=0; mark read=1; unread after=0;
-- B→A while friends=friends; remove=none; A→B, B→A=friends; A blocks B: relation=none, B sees A=0,
-- B sends=not found; token registered=1, token moved to C=0 for A.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  d uuid := gen_random_uuid();
  n int;
  t text;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);
  update public.profiles set display_name = 'Anna Test' where id = a;
  update public.profiles set display_name = 'Bohdan Test' where id = b;
  update public.profiles set display_name = 'Chrystia Test' where id = c;

  -- A guest (anonymous) cannot ask for friendship.
  perform set_config('request.jwt.claims',
    json_build_object('sub', d, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  set local role authenticated;
  begin
    perform public.send_friend_request(a);
    res := res || 'guest send=allowed; ';
  exception when insufficient_privilege then
    res := res || 'guest send=denied; ';
  end;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles where id = a;
  res := res || 'B sees A=' || n || '; ';
  select count(*) into n from public.profiles where id = d;
  res := res || 'B sees nameless D=' || n || '; ';
  select count(*) into n from public.search_people('ann');
  res := res || 'search «ann»=' || n || '; ';
  select count(*) into n from public.search_people('a');
  res := res || 'search «a»=' || n || '; ';
  reset role;

  -- A asks B, cancels, asks again; B accepts.
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'A→B=' || public.send_friend_request(b) || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'B relation=' || public.friend_relation(a) || '; ';
  select count(*) into n from public.notifications where kind = 'friend_request';
  res := res || 'B notified=' || n || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  perform public.cancel_friend_request(b);
  reset role;
  select count(*) into n from public.notifications where recipient_id = b;
  res := res || 'A cancels: B notified=' || n || '; ';

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'A→B again=' || public.send_friend_request(b) || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'B accepts=' || public.answer_friend_request(a, true) || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'A relation=' || public.friend_relation(b) || '; ';
  select count(*) into n from public.list_friends() where relation = 'friends';
  res := res || 'A friends=' || n || '; ';
  select friends_count into n from public.get_profile(b);
  res := res || 'B profile friends=' || n || '; ';
  reset role;

  -- Others do not see the pair, nor someone else's notifications.
  perform set_config('request.jwt.claims',
    json_build_object('sub', c, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.friend_requests;
  res := res || 'C reads A-B row=' || n || '; ';
  reset role;

  insert into public.notifications (recipient_id, kind, actor_id) values (a, 'friend_cooked', b);
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.notifications where recipient_id = a;
  res := res || 'B reads A''s notifications=' || n || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'mark read=' || public.mark_notifications_read() || '; ';
  select count(*) into n from public.notifications where read_at is null;
  res := res || 'unread after=' || n || '; ';
  reset role;

  -- Asking a friend again changes nothing; removing ends it; asking both ways makes friends.
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'B→A while friends=' || public.send_friend_request(a) || '; ';
  perform public.remove_friend(a);
  res := res || 'remove=' || public.friend_relation(a) || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  perform public.send_friend_request(b);
  reset role;
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  res := res || 'A→B, B→A=' || public.send_friend_request(a) || '; ';
  reset role;

  -- A blocks B: the friendship ends and B no longer finds A.
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  insert into public.blocks (blocker_id, blocked_id) values (a, b);
  res := res || 'A blocks B: relation=' || public.friend_relation(b) || '; ';
  reset role;
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.profiles where id = a;
  res := res || 'B sees A=' || n || '; ';
  begin
    perform public.send_friend_request(a);
    res := res || 'B sends=sent; ';
  exception when no_data_found then
    res := res || 'B sends=not found; ';
  end;
  reset role;

  -- Push tokens follow the account signed in on the device.
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  perform public.register_push_token('ExponentPushToken[test]', 'ios', 'de');
  select count(*) into n from public.push_tokens where locale = 'de';
  res := res || 'token registered=' || n || '; ';
  reset role;
  perform set_config('request.jwt.claims',
    json_build_object('sub', c, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  perform public.register_push_token('ExponentPushToken[test]', 'ios');
  reset role;
  select count(*) into n from public.push_tokens where token = 'ExponentPushToken[test]' and user_id = a;
  res := res || 'token moved to C=' || n || ' for A';

  raise exception 'RESULT: %', res;
end;
$$;
