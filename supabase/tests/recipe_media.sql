-- Photos of a user's recipes and collections (plan 2.6, П10; policies from
-- 20261206120000_recipes_and_book.sql and 20261208120000_community_read.sql). The app uploads a
-- cover or a step photo to `recipe-media/<userId>/<recipeId>/…` and a collection cover to
-- `recipe-media/<userId>/collections/<collectionId>/…` (services/sync/photos.ts).
--
-- Run it as the database owner. It always ends with an exception, so everything rolls back.
--
-- Expected (06.12.2026): own upload=ok; upload into another folder=denied; B reads public
-- approved=1; B reads private=0; B reads pending=0; B reads collection cover=0; A reads own=3
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  ra uuid;
  rp uuid;
  rq uuid;
  n int;
  res text := '';
begin
  insert into auth.users (id, instance_id, aud, role, is_anonymous)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', false),
         (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', true);

  insert into public.recipes (author_id, title, servings, locale, source, moderation)
  values (a, 'Борщ із фото', 4, 'uk', '{"type":"manual"}', 'approved') returning id into ra;
  insert into public.recipes (author_id, title, servings, locale, source, visibility, moderation)
  values (a, 'Приватний', 2, 'uk', '{"type":"manual"}', 'private', 'approved') returning id into rp;
  insert into public.recipes (author_id, title, servings, locale, source, moderation)
  values (a, 'На перевірці', 2, 'uk', '{"type":"manual"}', 'pending') returning id into rq;

  -- A uploads a cover of each recipe and a collection cover into their own folder.
  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  begin
    insert into storage.objects (bucket_id, name, owner_id) values
      ('recipe-media', a || '/' || ra || '/cover.jpg', a::text),
      ('recipe-media', a || '/' || rp || '/cover.jpg', a::text),
      ('recipe-media', a || '/' || rq || '/cover.jpg', a::text),
      ('recipe-media', a || '/collections/' || gen_random_uuid() || '/cover.jpg', a::text);
    res := res || 'own upload=ok; ';
  exception when insufficient_privilege then
    res := res || 'own upload=denied; ';
  end;
  begin
    insert into storage.objects (bucket_id, name, owner_id)
    values ('recipe-media', b || '/' || ra || '/cover.jpg', a::text);
    res := res || 'upload into another folder=ok; ';
  exception when insufficient_privilege then
    res := res || 'upload into another folder=denied; ';
  end;
  reset role;

  -- B (a guest) reads only the photos of a recipe it may read.
  perform set_config('request.jwt.claims',
    json_build_object('sub', b, 'role', 'authenticated', 'is_anonymous', true)::text, true);
  set local role authenticated;
  select count(*) into n from storage.objects
    where bucket_id = 'recipe-media' and name = a || '/' || ra || '/cover.jpg';
  res := res || 'B reads public approved=' || n || '; ';
  select count(*) into n from storage.objects
    where bucket_id = 'recipe-media' and name = a || '/' || rp || '/cover.jpg';
  res := res || 'B reads private=' || n || '; ';
  select count(*) into n from storage.objects
    where bucket_id = 'recipe-media' and name = a || '/' || rq || '/cover.jpg';
  res := res || 'B reads pending=' || n || '; ';
  select count(*) into n from storage.objects
    where bucket_id = 'recipe-media' and name like a || '/collections/%';
  res := res || 'B reads collection cover=' || n || '; ';
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', a, 'role', 'authenticated', 'is_anonymous', false)::text, true);
  set local role authenticated;
  select count(*) into n from storage.objects
    where bucket_id = 'recipe-media' and name like a || '/%/cover.jpg' and name not like '%/collections/%';
  res := res || 'A reads own=' || n;
  reset role;

  raise exception 'recipe_media: %', res;
end;
$$;
