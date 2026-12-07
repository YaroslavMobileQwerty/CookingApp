-- I3 «Запросити посиланням» (plan 4.3). The link carries a token, not just the inviter's id: whoever
-- opens it becomes the inviter's friend at once, so the token proves the inviter shared it. One
-- token per person, reused for every share.

create table public.friend_invites (
  token text primary key default replace(gen_random_uuid()::text, '-', ''),
  inviter_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.friend_invites enable row level security;
-- No policies: the two functions below are the only way in.
revoke all on public.friend_invites from anon, authenticated;
grant all on public.friend_invites to service_role;

create function public.create_friend_invite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
  result text;
begin
  insert into public.friend_invites (inviter_id) values (me)
    on conflict (inviter_id) do nothing;
  select token into result from public.friend_invites where inviter_id = me;
  return result;
end;
$$;

-- Returns the inviter and `friends`, or `self` when I open my own link. An unknown token or a block
-- between us answers «not found» (P0002).
create function public.accept_friend_invite(invite_token text)
returns table (inviter_id uuid, relation text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_member();
  inviter uuid;
begin
  select i.inviter_id into inviter from public.friend_invites i where i.token = invite_token;
  if inviter is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if inviter = me then
    return query select inviter, 'self'::text;
    return;
  end if;
  if private.is_blocked_between(inviter) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  delete from public.friend_requests f
    where (f.from_id = me and f.to_id = inviter) or (f.from_id = inviter and f.to_id = me);
  insert into public.friend_requests (from_id, to_id, status, answered_at)
    values (inviter, me, 'accepted', now());
  return query select inviter, 'friends'::text;
end;
$$;

revoke execute on function public.create_friend_invite() from public, anon;
revoke execute on function public.accept_friend_invite(text) from public, anon;
grant execute on function public.create_friend_invite() to authenticated;
grant execute on function public.accept_friend_invite(text) to authenticated;
