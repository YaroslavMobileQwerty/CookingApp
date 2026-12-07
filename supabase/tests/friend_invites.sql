-- Friend invites check (plan 4.3, migrations 20261209123000_friend_invites.sql and
-- 20261209124000_friend_invite_request.sql).
--
-- Run it as the database owner. It always ends with an exception, so everything rolls back.
--
-- Expected (06.12.2026): same token=true; own link=self; table hidden; guest=denied;
-- B had asked A=friends, relation=friends; bad token=not found; A pending request notes left=0;
-- D opens=received, relation=received, D request notes=1; again=received; blocked=not found
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  d uuid := gen_random_uuid();
  g uuid := gen_random_uuid();
  t1 text;
  t2 text;
  n int;
  rel text;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);
  update public.profiles set display_name = 'Anna Test' where id = a;

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  t1 := public.create_friend_invite();
  t2 := public.create_friend_invite();
  res := res || 'same token=' || (t1 = t2) || '; ';
  select relation into rel from public.accept_friend_invite(t1);
  res := res || 'own link=' || rel || '; ';
  begin
    perform count(*) from public.friend_invites;
    res := res || 'table readable; ';
  exception when insufficient_privilege then
    res := res || 'table hidden; ';
  end;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', g, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  set local role authenticated;
  begin
    perform public.accept_friend_invite(t1);
    res := res || 'guest=accepted; ';
  exception when insufficient_privilege then
    res := res || 'guest=denied; ';
  end;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  perform public.send_friend_request(a);
  select relation into rel from public.accept_friend_invite(t1);
  res := res || 'B had asked A=' || rel || ', relation=' || public.friend_relation(a) || '; ';
  begin
    perform public.accept_friend_invite('nope');
    res := res || 'bad token=ok; ';
  exception when no_data_found then
    res := res || 'bad token=not found; ';
  end;
  reset role;
  select count(*) into n from public.notifications
    where recipient_id = a and kind = 'friend_request' and read_at is null;
  res := res || 'A pending request notes left=' || n || '; ';

  perform set_config('request.jwt.claims',
    json_build_object('sub', d, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select relation into rel from public.accept_friend_invite(t1);
  res := res || 'D opens=' || rel || ', relation=' || public.friend_relation(a) || ', ';
  reset role;
  select count(*) into n from public.notifications
    where recipient_id = d and kind = 'friend_request' and actor_id = a;
  res := res || 'D request notes=' || n || '; ';
  perform set_config('request.jwt.claims',
    json_build_object('sub', d, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select relation into rel from public.accept_friend_invite(t1);
  res := res || 'again=' || rel || '; ';
  reset role;

  insert into public.blocks (blocker_id, blocked_id) values (a, c);
  perform set_config('request.jwt.claims',
    json_build_object('sub', c, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  begin
    perform public.accept_friend_invite(t1);
    res := res || 'blocked=accepted';
  exception when no_data_found then
    res := res || 'blocked=not found';
  end;
  reset role;
  raise exception 'RESULT: %', res;
end;
$$;
