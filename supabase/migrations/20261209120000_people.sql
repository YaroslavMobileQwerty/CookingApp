-- Plan 4.3 · people (docs/06-interactions/I-people.md): profiles others can read, friends and
-- requests (I2, I3), the notifications feed (I4), push tokens, and the I5 settings the server needs
-- to decide on a push. Comments, questions and «приготували» write into the feed in 4.4.

-- Profiles ---------------------------------------------------------------------------------------

-- I1 «про себе», up to 160.
alter table public.profiles
  add column bio text check (char_length(bio) <= 160);

-- A person with a name is visible to everyone signed in, unless one blocked the other. An anonymous
-- account has no name and stays invisible.
create policy "profiles: named are readable"
  on public.profiles for select to authenticated
  using (display_name is not null and not private.is_blocked_between(id));

-- Avatars are read with the profile.
create policy "avatars: readable with the profile"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and exists (
      select 1 from public.profiles p
      where p.id::text = (storage.foldername(name))[1]
        and p.display_name is not null
        and not private.is_blocked_between(p.id)
    )
  );

-- I5 · «Сповіщення» (comments and questions, friends) and «Нові рецепти бачать». Timer
-- notifications are local and stay on the device.
alter table public.user_preferences
  add column notify_comments boolean not null default true,
  add column notify_friends boolean not null default true,
  add column new_recipe_visibility text not null default 'public'
    check (new_recipe_visibility in ('public', 'private'));

-- Friends ----------------------------------------------------------------------------------------

-- One row per pair and direction: a request while `pending`, a friendship once `accepted`. Written
-- only through the functions below.
create table public.friend_requests (
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  primary key (from_id, to_id),
  check (from_id <> to_id)
);

create index friend_requests_to_id_idx on public.friend_requests (to_id);

alter table public.friend_requests enable row level security;

create policy "friend_requests: both sides read"
  on public.friend_requests for select to authenticated
  using ((select auth.uid()) in (from_id, to_id));

revoke all on public.friend_requests from anon, authenticated;
grant select on public.friend_requests to authenticated;
grant all on public.friend_requests to service_role;

-- Friends and the people who asked me are readable even without a name.
create policy "profiles: friends and requests are readable"
  on public.profiles for select to authenticated
  using (
    exists (
      select 1 from public.friend_requests f
      where (f.from_id = (select auth.uid()) and f.to_id = profiles.id)
         or (f.to_id = (select auth.uid()) and f.from_id = profiles.id)
    )
  );

-- Where I stand with `other`: self, friends, sent (I asked), received (they asked), none.
create function public.friend_relation(other uuid)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select case
    when other = (select auth.uid()) then 'self'
    when exists (
      select 1 from public.friend_requests f
      where f.status = 'accepted'
        and ((f.from_id = (select auth.uid()) and f.to_id = other)
          or (f.from_id = other and f.to_id = (select auth.uid())))
    ) then 'friends'
    when exists (
      select 1 from public.friend_requests f
      where f.status = 'pending' and f.from_id = (select auth.uid()) and f.to_id = other
    ) then 'sent'
    when exists (
      select 1 from public.friend_requests f
      where f.status = 'pending' and f.from_id = other and f.to_id = (select auth.uid())
    ) then 'received'
    else 'none'
  end;
$$;

-- Public actions ask a guest to sign in first (README «Дії, для яких потрібен вхід»).
create function private.require_member()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  return me;
end;
$$;

-- I2 / I3 «Додати в друзі». If they already asked me, this accepts their request. Returns the
-- relation after.
create function public.send_friend_request(target uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
begin
  if target = me then
    raise exception 'cannot befriend yourself' using errcode = '22023';
  end if;
  if private.is_blocked_between(target)
    or not exists (select 1 from public.profiles p where p.id = target) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  update public.friend_requests
    set status = 'accepted', answered_at = now()
    where from_id = target and to_id = me and status = 'pending';
  if found then
    return 'friends';
  end if;
  if exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.from_id = me and f.to_id = target) or (f.from_id = target and f.to_id = me))
  ) then
    return 'friends';
  end if;
  insert into public.friend_requests (from_id, to_id) values (me, target)
    on conflict do nothing;
  return 'sent';
end;
$$;

-- I2 «Запит надіслано» → «Скасувати запит?».
create function public.cancel_friend_request(target uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.friend_requests
  where from_id = (select auth.uid()) and to_id = target and status = 'pending';
$$;

-- I2, I3, I4 «Прийняти» / «Відхилити».
create function public.answer_friend_request(requester uuid, accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
begin
  if accept then
    update public.friend_requests
      set status = 'accepted', answered_at = now()
      where from_id = requester and to_id = me and status = 'pending';
    return case when found then 'friends' else public.friend_relation(requester) end;
  end if;
  delete from public.friend_requests
    where from_id = requester and to_id = me and status = 'pending';
  return 'none';
end;
$$;

-- I2 «Друзі» → «Видалити з друзів», I3 swipe.
create function public.remove_friend(other uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.friend_requests
  where status = 'accepted'
    and ((from_id = (select auth.uid()) and to_id = other)
      or (from_id = other and to_id = (select auth.uid())));
$$;

-- Blocking breaks the friendship and drops requests both ways (I2 «Заблокувати»).
create function private.drop_friendship_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.friend_requests
  where (from_id = new.blocker_id and to_id = new.blocked_id)
     or (from_id = new.blocked_id and to_id = new.blocker_id);
  return new;
end;
$$;

create trigger blocks_drop_friendship
  after insert on public.blocks
  for each row execute function private.drop_friendship_on_block();

-- I3 «Друзі» and «Запити»: the people, with their names and avatars.
create function public.list_friends()
returns table (id uuid, display_name text, avatar_path text, relation text, since timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id,
    p.display_name,
    p.avatar_path,
    case
      when f.status = 'accepted' then 'friends'
      when f.from_id = (select auth.uid()) then 'sent'
      else 'received'
    end,
    coalesce(f.answered_at, f.created_at)
  from public.friend_requests f
  join public.profiles p
    on p.id = case when f.from_id = (select auth.uid()) then f.to_id else f.from_id end
  where (select auth.uid()) in (f.from_id, f.to_id)
  order by coalesce(f.answered_at, f.created_at) desc;
$$;

-- I3 «Поле пошуку людей»: by name, two characters and more, not me.
create function public.search_people(search_query text)
returns table (id uuid, display_name text, avatar_path text, relation text)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.display_name, p.avatar_path, public.friend_relation(p.id)
  from public.profiles p
  where char_length(btrim(coalesce(search_query, ''))) >= 2
    and p.id <> (select auth.uid())
    and p.display_name is not null
    and strpos(lower(p.display_name), lower(btrim(search_query))) > 0
  order by strpos(lower(p.display_name), lower(btrim(search_query))), p.display_name
  limit 30;
$$;

-- I2 · the profile with its counts and where I stand.
create function public.get_profile(target uuid)
returns table (
  id uuid,
  display_name text,
  avatar_path text,
  bio text,
  relation text,
  friends_count bigint,
  recipes_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.display_name,
    p.avatar_path,
    p.bio,
    public.friend_relation(p.id),
    (select count(*) from public.friend_requests f
      where f.status = 'accepted' and p.id in (f.from_id, f.to_id)),
    (select count(*) from public.recipes r
      where r.author_id = p.id and r.deleted_at is null
        and (p.id = (select auth.uid())
          or (r.visibility = 'public' and r.moderation = 'approved')))
  from public.profiles p
  where p.id = target
    and (p.id = (select auth.uid())
      or ((p.display_name is not null
          or exists (
            select 1 from public.friend_requests f
            where (f.from_id = (select auth.uid()) and f.to_id = p.id)
               or (f.to_id = (select auth.uid()) and f.from_id = p.id)))
        and not private.is_blocked_between(p.id)));
$$;

-- Notifications ----------------------------------------------------------------------------------

-- I4: comment, question and answer (4.4), friend request, a friend cooked my recipe (4.4).
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users (id) on delete cascade,
  kind text not null
    check (kind in ('comment', 'question', 'answer', 'friend_request', 'friend_cooked')),
  actor_id uuid references auth.users (id) on delete cascade,
  recipe_id uuid references public.recipes (id) on delete cascade,
  -- The comment or photo the record opens (4.4).
  target_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);

alter table public.notifications enable row level security;

create policy "notifications: recipient reads"
  on public.notifications for select to authenticated
  using ((select auth.uid()) = recipient_id and not private.is_blocked_between(actor_id));

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant all on public.notifications to service_role;

-- I4 · a record opened, or «Позначити все прочитаним» (no ids). Returns how many changed.
create function public.mark_notifications_read(ids uuid[] default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer;
begin
  update public.notifications
    set read_at = now()
    where recipient_id = (select auth.uid())
      and read_at is null
      and (ids is null or id = any (ids));
  get diagnostics changed = row_count;
  return changed;
end;
$$;

-- A request writes a record for the person asked; a cancelled or answered request takes it away.
create function private.notify_friend_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    insert into public.notifications (recipient_id, kind, actor_id)
      values (new.to_id, 'friend_request', new.from_id);
  elsif tg_op = 'DELETE' and old.status = 'pending' then
    delete from public.notifications
      where recipient_id = old.to_id and actor_id = old.from_id and kind = 'friend_request'
        and read_at is null;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger friend_requests_notify
  after insert or delete on public.friend_requests
  for each row execute function private.notify_friend_request();

-- Push tokens ------------------------------------------------------------------------------------

-- The Expo push token of each device signed in. A device that changes account moves its token.
create table public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);

create index push_tokens_user_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

create policy "push_tokens: owner reads"
  on public.push_tokens for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.push_tokens from anon, authenticated;
grant select on public.push_tokens to authenticated;
grant all on public.push_tokens to service_role;

create function public.register_push_token(device_token text, device_platform text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.push_tokens (token, user_id, platform)
    values (device_token, (select auth.uid()), device_platform)
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
$$;

create function public.forget_push_token(device_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens where token = device_token and user_id = (select auth.uid());
$$;

-- Grants -----------------------------------------------------------------------------------------

revoke execute on function public.friend_relation(uuid) from public, anon;
revoke execute on function public.send_friend_request(uuid) from public, anon;
revoke execute on function public.cancel_friend_request(uuid) from public, anon;
revoke execute on function public.answer_friend_request(uuid, boolean) from public, anon;
revoke execute on function public.remove_friend(uuid) from public, anon;
revoke execute on function public.list_friends() from public, anon;
revoke execute on function public.search_people(text) from public, anon;
revoke execute on function public.get_profile(uuid) from public, anon;
revoke execute on function public.mark_notifications_read(uuid[]) from public, anon;
revoke execute on function public.register_push_token(text, text) from public, anon;
revoke execute on function public.forget_push_token(text) from public, anon;
revoke execute on function private.require_member() from public, anon;
revoke execute on function private.drop_friendship_on_block() from public, anon, authenticated;
revoke execute on function private.notify_friend_request() from public, anon, authenticated;

grant execute on function public.friend_relation(uuid) to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.cancel_friend_request(uuid) to authenticated;
grant execute on function public.answer_friend_request(uuid, boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.list_friends() to authenticated;
grant execute on function public.search_people(text) to authenticated;
grant execute on function public.get_profile(uuid) to authenticated;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.forget_push_token(text) to authenticated;
grant execute on function private.require_member() to authenticated;
