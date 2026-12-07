-- Comments and photos check (plan 4.4, migration 20261210120000_comments_photos.sql).
--
-- Run it as the database owner. It always ends with an exception, so everything rolls back.
--
-- Expected (06.12.2026): guest post=denied; A note=comment; reply kind=question; B answer note=1;
-- counts=1/3 (the question and its two replies); list=1 comment; replies=2, first answer=true;
-- not author marks=denied; likes=1, again=1, unliked=0; C friend photo note=1;
-- D stranger photo note=0; feed for A=1; private recipe=not found; blocked sees comments=0;
-- hidden comment for B=0, for its author=1; delete drops replies=0, notes left=0
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  d uuid := gen_random_uuid();
  g uuid := gen_random_uuid();
  ra uuid;
  rp uuid;
  q uuid;
  cm uuid;
  r1 uuid;
  r2 uuid;
  n int;
  t text;
  ok boolean;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (c, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (d, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);
  update public.profiles set display_name = 'Anna' where id = a;
  update public.profiles set display_name = 'Bohdan' where id = b;

  insert into public.recipes (author_id, title, servings, locale, source, moderation)
  values (a, 'Борщ тестовий', 4, 'uk', '{"type":"manual"}', 'approved') returning id into ra;
  insert into public.recipes (author_id, title, servings, locale, source, visibility, moderation)
  values (a, 'Приватний', 2, 'uk', '{"type":"manual"}', 'private', 'approved') returning id into rp;
  -- A and C are friends.
  insert into public.friend_requests (from_id, to_id, status) values (a, c, 'accepted');

  -- A guest cannot write.
  perform set_config('request.jwt.claims',
    json_build_object('sub', g, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  set local role authenticated;
  begin
    perform public.post_comment(ra, 'comment', 'Привіт');
    res := res || 'guest post=ok; ';
  exception when insufficient_privilege then
    res := res || 'guest post=denied; ';
  end;
  reset role;

  -- B comments and asks.
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  cm := public.post_comment(ra, 'comment', 'Смачно');
  q := public.post_comment(ra, 'question', 'Скільки буряка?');
  reset role;
  select kind into t from public.notifications where recipient_id = a and target_id = cm;
  res := res || 'A note=' || coalesce(t, 'none') || '; ';

  -- A replies twice in the question thread, passing «comment»: the reply takes the thread's kind.
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  r1 := public.post_comment(ra, 'comment', 'Два', null, q);
  r2 := public.post_comment(ra, 'comment', 'Або три', null, q);
  select kind into t from public.comments where id = r1;
  res := res || 'reply kind=' || t || '; ';
  reset role;
  select count(*) into n from public.notifications
    where recipient_id = b and kind = 'answer' and target_id = r1;
  res := res || 'B answer note=' || n || '; ';

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select comments || '/' || questions into t from public.comment_counts(ra);
  res := res || 'counts=' || t || '; ';
  select count(*) into n from public.list_comments(ra, 'comment');
  res := res || 'list=' || n || ' comment; ';
  perform public.mark_question_answer(r2, true);
  select count(*) into n from public.list_replies(q);
  select is_answer into ok from public.list_replies(q) limit 1;
  res := res || 'replies=' || n || ', first answer=' || ok || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  begin
    perform public.mark_question_answer(r1, true);
    res := res || 'not author marks=ok; ';
  exception when insufficient_privilege then
    res := res || 'not author marks=denied; ';
  end;
  n := public.set_comment_like(cm, true);
  res := res || 'likes=' || n;
  n := public.set_comment_like(cm, true);
  res := res || ', again=' || n;
  n := public.set_comment_like(cm, false);
  res := res || ', unliked=' || n || '; ';
  reset role;

  -- C (a friend) and D (a stranger) post photos of the dish.
  perform set_config('request.jwt.claims',
    json_build_object('sub', c, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  perform public.post_cooked_photo(ra, c || '/p1.jpg', 'Вийшло!');
  reset role;
  select count(*) into n from public.notifications where recipient_id = a and kind = 'friend_cooked';
  res := res || 'C friend photo note=' || n || '; ';
  perform set_config('request.jwt.claims',
    json_build_object('sub', d, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  perform public.post_cooked_photo(ra, d || '/p2.jpg', '');
  reset role;
  select count(*) into n from public.notifications
    where recipient_id = a and kind = 'friend_cooked' and actor_id = d;
  res := res || 'D stranger photo note=' || n || '; ';

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.friends_feed();
  res := res || 'feed for A=' || n || '; ';
  reset role;

  -- B cannot comment on A's private recipe.
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  begin
    perform public.post_comment(rp, 'comment', 'Ой');
    res := res || 'private recipe=ok; ';
  exception when no_data_found then
    res := res || 'private recipe=not found; ';
  end;
  reset role;

  -- D blocks B: D no longer sees B's comments.
  insert into public.blocks (blocker_id, blocked_id) values (d, b);
  perform set_config('request.jwt.claims',
    json_build_object('sub', d, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.comments where author_id = b;
  res := res || 'blocked sees comments=' || n || '; ';
  reset role;

  -- The queue hides A's reply r1: others stop seeing it, its author still does.
  perform public.resolve_reports('comment', r1, 'hide');
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.comments where id = r1;
  res := res || 'hidden comment for B=' || n;
  reset role;
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from public.comments where id = r1;
  res := res || ', for its author=' || n || '; ';
  reset role;

  -- B deletes the question: the replies and the unread notes go with it.
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  delete from public.comments where id = q;
  reset role;
  select count(*) into n from public.comments where parent_id = q;
  res := res || 'delete drops replies=' || n;
  select count(*) into n from public.notifications where target_id in (q, r1, r2);
  res := res || ', notes left=' || n;
  raise exception 'RESULT: %', res;
end;
$$;
