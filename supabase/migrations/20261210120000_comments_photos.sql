-- Plan 4.4 · comments and photos (docs/06-interactions/D-recipe.md D3, D4; F-cooking.md F7;
-- B-today.md «Від друзів»). Comments and questions with replies, likes and the author's answer
-- mark; photos of cooked dishes with likes; the notifications they write into I4; the friends feed
-- of B1; hiding a comment or photo from the report queue.
--
-- Everything is read through the recipe: a comment or photo is visible to whoever can read its
-- recipe (the recipe policies decide), unless it was hidden after a report or its author and the
-- reader blocked one another. Writing needs an account (`private.require_member`).

-- Media -------------------------------------------------------------------------------------------

-- Comment photos and cooked-dish photos: `<authorId>/<file>`.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('community-media', 'community-media', false, 10485760,
   array['image/jpeg', 'image/png', 'image/webp']);

create policy "community-media: readable unless blocked"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'community-media'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or not private.is_blocked_between(((storage.foldername(name))[1])::uuid)
    )
  );

create policy "community-media: owner uploads"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'community-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
  );

create policy "community-media: owner deletes"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'community-media' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Comments ----------------------------------------------------------------------------------------

-- D3: a comment or a question; a reply belongs to a top-level one of the same recipe and takes its
-- kind, so it shows in the same tab. Text up to 1000 (assumption: D3 gives no limit); a record
-- needs text or a photo.
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  kind text not null check (kind in ('comment', 'question')),
  body text not null default '' check (char_length(body) <= 1000),
  photo_path text,
  -- «Позначити відповіддю»: a reply in a question thread, set by the recipe's author.
  is_answer boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check (char_length(btrim(body)) > 0 or photo_path is not null)
);

create index comments_recipe_idx on public.comments (recipe_id, kind, created_at desc)
  where parent_id is null;
create index comments_parent_idx on public.comments (parent_id, created_at);
create index comments_author_idx on public.comments (author_id);

alter table public.comments enable row level security;

create policy "comments: readable with the recipe"
  on public.comments for select to authenticated
  using (
    exists (select 1 from public.recipes r where r.id = recipe_id)
    and (author_id = (select auth.uid()) or (not hidden and not private.is_blocked_between(author_id)))
  );

create policy "comments: author deletes"
  on public.comments for delete to authenticated
  using (author_id = (select auth.uid()));

revoke all on public.comments from anon, authenticated;
grant select, delete on public.comments to authenticated;
grant all on public.comments to service_role;

create table public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index comment_likes_user_idx on public.comment_likes (user_id);

alter table public.comment_likes enable row level security;

create policy "comment_likes: own"
  on public.comment_likes for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.comment_likes from anon, authenticated;
grant select on public.comment_likes to authenticated;
grant all on public.comment_likes to service_role;

-- Cooked photos -----------------------------------------------------------------------------------

-- D4 and F7 «Показати всім»: a photo of the dish, caption up to 140. «Лише для себе» never leaves the
-- device.
create table public.cooked_photos (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  photo_path text not null,
  caption text not null default '' check (char_length(caption) <= 140),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index cooked_photos_recipe_idx on public.cooked_photos (recipe_id, created_at desc);
create index cooked_photos_author_idx on public.cooked_photos (author_id, created_at desc);

alter table public.cooked_photos enable row level security;

create policy "cooked_photos: readable with the recipe"
  on public.cooked_photos for select to authenticated
  using (
    exists (select 1 from public.recipes r where r.id = recipe_id)
    and (author_id = (select auth.uid()) or (not hidden and not private.is_blocked_between(author_id)))
  );

create policy "cooked_photos: author deletes"
  on public.cooked_photos for delete to authenticated
  using (author_id = (select auth.uid()));

revoke all on public.cooked_photos from anon, authenticated;
grant select, delete on public.cooked_photos to authenticated;
grant all on public.cooked_photos to service_role;

create table public.cooked_photo_likes (
  photo_id uuid not null references public.cooked_photos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (photo_id, user_id)
);

create index cooked_photo_likes_user_idx on public.cooked_photo_likes (user_id);

alter table public.cooked_photo_likes enable row level security;

create policy "cooked_photo_likes: own"
  on public.cooked_photo_likes for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.cooked_photo_likes from anon, authenticated;
grant select on public.cooked_photo_likes to authenticated;
grant all on public.cooked_photo_likes to service_role;

-- Writing -----------------------------------------------------------------------------------------

-- Whether I can read this recipe: the recipe policies spelled out, so the answer is the same when
-- asked from a security definer function, where those policies do not apply.
create function private.can_read_recipe(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.recipes r
    where r.id = target
      and (
        r.author_id is null
        or r.author_id = (select auth.uid())
        or (r.visibility = 'public' and r.moderation = 'approved' and r.deleted_at is null
            and not private.is_blocked_between(r.author_id))
      )
  );
$$;

-- D3 «Надіслати». A reply takes the kind and recipe of its thread. Returns the new comment's id.
create function public.post_comment(
  target_recipe uuid,
  comment_kind text,
  comment_body text,
  comment_photo text default null,
  reply_to uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
  thread public.comments;
  new_id uuid;
begin
  if not private.can_read_recipe(target_recipe) then
    raise exception 'recipe not found' using errcode = 'P0002';
  end if;
  if comment_photo is not null and (storage.foldername(comment_photo))[1] <> me::text then
    raise exception 'not your photo' using errcode = '42501';
  end if;
  if reply_to is not null then
    select * into thread from public.comments c
      where c.id = reply_to and c.recipe_id = target_recipe and c.parent_id is null
        and not c.hidden and not private.is_blocked_between(c.author_id);
    if not found then
      raise exception 'comment not found' using errcode = 'P0002';
    end if;
    comment_kind := thread.kind;
  end if;
  insert into public.comments (recipe_id, author_id, parent_id, kind, body, photo_path)
    values (target_recipe, me, reply_to, comment_kind, btrim(coalesce(comment_body, '')),
            comment_photo)
    returning id into new_id;
  return new_id;
end;
$$;

-- D3 «Серце». Returns the new count.
create function public.set_comment_like(target uuid, liked boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
  total integer;
begin
  if not exists (
    select 1 from public.comments c
    where c.id = target and private.can_read_recipe(c.recipe_id)
      and not c.hidden and not private.is_blocked_between(c.author_id)
  ) then
    raise exception 'comment not found' using errcode = 'P0002';
  end if;
  if liked then
    insert into public.comment_likes (comment_id, user_id) values (target, me)
      on conflict do nothing;
  else
    delete from public.comment_likes where comment_id = target and user_id = me;
  end if;
  select count(*) into total from public.comment_likes where comment_id = target;
  return total;
end;
$$;

-- D3 «Позначити відповіддю»: the recipe's author, on a reply in a question thread. One answer per
-- thread (assumption): marking another moves the mark; choosing it again removes it.
create function public.mark_question_answer(target uuid, marked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
  reply public.comments;
begin
  select c.* into reply from public.comments c
    join public.recipes r on r.id = c.recipe_id
    where c.id = target and c.parent_id is not null and c.kind = 'question'
      and r.author_id = me;
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if marked then
    update public.comments set is_answer = false
      where parent_id = reply.parent_id and is_answer and id <> target;
  end if;
  update public.comments set is_answer = marked where id = target;
end;
$$;

-- D4 «Опублікувати» and F7 «Показати всім». Returns the new photo's id.
create function public.post_cooked_photo(target_recipe uuid, photo text, photo_caption text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
  new_id uuid;
begin
  if not private.can_read_recipe(target_recipe) then
    raise exception 'recipe not found' using errcode = 'P0002';
  end if;
  if (storage.foldername(photo))[1] <> me::text then
    raise exception 'not your photo' using errcode = '42501';
  end if;
  insert into public.cooked_photos (recipe_id, author_id, photo_path, caption)
    values (target_recipe, me, photo, btrim(coalesce(photo_caption, '')))
    returning id into new_id;
  return new_id;
end;
$$;

-- D4 «Серце». Returns the new count.
create function public.set_cooked_photo_like(target uuid, liked boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
  total integer;
begin
  if not exists (
    select 1 from public.cooked_photos p
    where p.id = target and private.can_read_recipe(p.recipe_id)
      and not p.hidden and not private.is_blocked_between(p.author_id)
  ) then
    raise exception 'photo not found' using errcode = 'P0002';
  end if;
  if liked then
    insert into public.cooked_photo_likes (photo_id, user_id) values (target, me)
      on conflict do nothing;
  else
    delete from public.cooked_photo_likes where photo_id = target and user_id = me;
  end if;
  select count(*) into total from public.cooked_photo_likes where photo_id = target;
  return total;
end;
$$;

-- Reading -----------------------------------------------------------------------------------------

-- D3 and the D1 preview: top-level records of one kind, newest first, 20 a page before a moment.
-- Security invoker: the policies above decide what I see.
create function public.list_comments(
  target_recipe uuid,
  comment_kind text,
  before_at timestamptz default null,
  page_size integer default 20
)
returns table (
  id uuid,
  author_id uuid,
  author_name text,
  author_avatar text,
  kind text,
  body text,
  photo_path text,
  created_at timestamptz,
  likes_count integer,
  is_liked boolean,
  replies_count integer,
  has_answer boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.id, c.author_id, p.display_name, p.avatar_path, c.kind, c.body, c.photo_path,
         c.created_at,
         (select count(*)::int from public.comment_likes l where l.comment_id = c.id),
         exists (select 1 from public.comment_likes l
                 where l.comment_id = c.id and l.user_id = (select auth.uid())),
         (select count(*)::int from public.comments r where r.parent_id = c.id),
         exists (select 1 from public.comments r where r.parent_id = c.id and r.is_answer)
  from public.comments c
  left join public.profiles p on p.id = c.author_id
  where c.recipe_id = target_recipe and c.kind = comment_kind and c.parent_id is null
    and (before_at is null or c.created_at < before_at)
  order by c.created_at desc
  limit least(greatest(page_size, 1), 50);
$$;

-- D3 «Показати відповіді (N)»: the marked answer first, then oldest first.
create function public.list_replies(thread uuid)
returns table (
  id uuid,
  author_id uuid,
  author_name text,
  author_avatar text,
  body text,
  photo_path text,
  created_at timestamptz,
  likes_count integer,
  is_liked boolean,
  is_answer boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.id, c.author_id, p.display_name, p.avatar_path, c.body, c.photo_path, c.created_at,
         (select count(*)::int from public.comment_likes l where l.comment_id = c.id),
         exists (select 1 from public.comment_likes l
                 where l.comment_id = c.id and l.user_id = (select auth.uid())),
         c.is_answer
  from public.comments c
  left join public.profiles p on p.id = c.author_id
  where c.parent_id = thread
  order by c.is_answer desc, c.created_at;
$$;

-- D1 «Усі коментарі (N)» and the D3 tabs: everything readable, replies included.
create function public.comment_counts(target_recipe uuid)
returns table (comments integer, questions integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*) filter (where c.kind = 'comment')::int,
         count(*) filter (where c.kind = 'question')::int
  from public.comments c
  where c.recipe_id = target_recipe;
$$;

-- D4, the D1 strip, I1 and I2 «Фото»: one recipe's photos or one person's, newest first.
create function public.list_cooked_photos(
  target_recipe uuid default null,
  target_author uuid default null,
  before_at timestamptz default null,
  page_size integer default 30
)
returns table (
  id uuid,
  recipe_id uuid,
  author_id uuid,
  author_name text,
  author_avatar text,
  photo_path text,
  caption text,
  created_at timestamptz,
  likes_count integer,
  is_liked boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select ph.id, ph.recipe_id, ph.author_id, p.display_name, p.avatar_path, ph.photo_path,
         ph.caption, ph.created_at,
         (select count(*)::int from public.cooked_photo_likes l where l.photo_id = ph.id),
         exists (select 1 from public.cooked_photo_likes l
                 where l.photo_id = ph.id and l.user_id = (select auth.uid()))
  from public.cooked_photos ph
  left join public.profiles p on p.id = ph.author_id
  where (target_recipe is null or ph.recipe_id = target_recipe)
    and (target_author is null or ph.author_id = target_author)
    and (target_recipe is not null or target_author is not null)
    and (before_at is null or ph.created_at < before_at)
  order by ph.created_at desc
  limit least(greatest(page_size, 1), 60);
$$;

-- B1 «Від друзів»: what my friends cooked and showed, newest first. `has_friends` tells the
-- section from the «Знайди друзів» card.
create function public.friends_feed(page_size integer default 10)
returns table (
  photo_id uuid,
  recipe_id uuid,
  recipe_title text,
  friend_id uuid,
  friend_name text,
  friend_avatar text,
  photo_path text,
  caption text,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select ph.id, ph.recipe_id, r.title, ph.author_id, p.display_name, p.avatar_path,
         ph.photo_path, ph.caption, ph.created_at
  from public.cooked_photos ph
  join public.recipes r on r.id = ph.recipe_id
  left join public.profiles p on p.id = ph.author_id
  where exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.from_id = (select auth.uid()) and f.to_id = ph.author_id)
        or (f.to_id = (select auth.uid()) and f.from_id = ph.author_id))
  )
  order by ph.created_at desc
  limit least(greatest(page_size, 1), 30);
$$;

-- Notifications -----------------------------------------------------------------------------------

-- I4: a top-level comment or question goes to the recipe's author; a reply to the one it answers.
-- Never to myself, and not for a base recipe without an author.
create function private.notify_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
  note_kind text;
begin
  if tg_op = 'DELETE' then
    delete from public.notifications where target_id = old.id and read_at is null;
    return old;
  end if;
  if new.parent_id is null then
    select r.author_id into recipient from public.recipes r where r.id = new.recipe_id;
    note_kind := new.kind;
  else
    select c.author_id into recipient from public.comments c where c.id = new.parent_id;
    note_kind := 'answer';
  end if;
  if recipient is not null and recipient <> new.author_id then
    insert into public.notifications (recipient_id, kind, actor_id, recipe_id, target_id)
      values (recipient, note_kind, new.author_id, new.recipe_id, new.id);
  end if;
  return new;
end;
$$;

create trigger comments_notify
  after insert or delete on public.comments
  for each row execute function private.notify_comment();

-- I4 «друг приготував твій рецепт»: a friend's photo on my recipe.
create function private.notify_cooked_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
begin
  if tg_op = 'DELETE' then
    delete from public.notifications where target_id = old.id and read_at is null;
    return old;
  end if;
  select r.author_id into recipient from public.recipes r where r.id = new.recipe_id;
  if recipient is not null and recipient <> new.author_id and exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.from_id = recipient and f.to_id = new.author_id)
        or (f.to_id = recipient and f.from_id = new.author_id))
  ) then
    insert into public.notifications (recipient_id, kind, actor_id, recipe_id, target_id)
      values (recipient, 'friend_cooked', new.author_id, new.recipe_id, new.id);
  end if;
  return new;
end;
$$;

create trigger cooked_photos_notify
  after insert or delete on public.cooked_photos
  for each row execute function private.notify_cooked_photo();

-- Moderation --------------------------------------------------------------------------------------

-- The report queue's «hide» now covers comments and photos too.
create or replace function public.resolve_reports(kind text, target uuid, decision text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  closed integer;
begin
  if decision not in ('hide', 'dismiss') then
    raise exception 'unknown decision %', decision using errcode = '22023';
  end if;
  if decision = 'hide' then
    case kind
      when 'recipe' then update public.recipes set moderation = 'hidden' where id = target;
      when 'comment' then update public.comments set hidden = true where id = target;
      when 'photo' then update public.cooked_photos set hidden = true where id = target;
      else null;
    end case;
  end if;
  update public.reports
    set status = case decision when 'hide' then 'hidden' else 'dismissed' end
    where target_kind = kind and target_id = target and status = 'open';
  get diagnostics closed = row_count;
  return closed;
end;
$$;

-- Grants ------------------------------------------------------------------------------------------

revoke execute on function private.notify_comment() from public, anon, authenticated;
revoke execute on function private.notify_cooked_photo() from public, anon, authenticated;
revoke execute on function private.can_read_recipe(uuid) from public, anon;
grant execute on function private.can_read_recipe(uuid) to authenticated;

revoke execute on function public.post_comment(uuid, text, text, text, uuid) from public, anon;
revoke execute on function public.set_comment_like(uuid, boolean) from public, anon;
revoke execute on function public.mark_question_answer(uuid, boolean) from public, anon;
revoke execute on function public.post_cooked_photo(uuid, text, text) from public, anon;
revoke execute on function public.set_cooked_photo_like(uuid, boolean) from public, anon;
revoke execute on function public.list_comments(uuid, text, timestamptz, integer) from public, anon;
revoke execute on function public.list_replies(uuid) from public, anon;
revoke execute on function public.comment_counts(uuid) from public, anon;
revoke execute on function public.list_cooked_photos(uuid, uuid, timestamptz, integer)
  from public, anon;
revoke execute on function public.friends_feed(integer) from public, anon;

grant execute on function public.post_comment(uuid, text, text, text, uuid) to authenticated;
grant execute on function public.set_comment_like(uuid, boolean) to authenticated;
grant execute on function public.mark_question_answer(uuid, boolean) to authenticated;
grant execute on function public.post_cooked_photo(uuid, text, text) to authenticated;
grant execute on function public.set_cooked_photo_like(uuid, boolean) to authenticated;
grant execute on function public.list_comments(uuid, text, timestamptz, integer) to authenticated;
grant execute on function public.list_replies(uuid) to authenticated;
grant execute on function public.comment_counts(uuid) to authenticated;
grant execute on function public.list_cooked_photos(uuid, uuid, timestamptz, integer)
  to authenticated;
grant execute on function public.friends_feed(integer) to authenticated;
