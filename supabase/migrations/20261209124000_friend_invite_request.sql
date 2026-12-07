-- J · «Посилання-запрошення в друзі» opens the inviter's I2 «із запитом у друзі», and I3 says the
-- one who opened it «одразу бачить запит у друзі». 20261209123000 made the two friends at once;
-- now opening the link puts the inviter's request in front of me, and I answer it as any other.
--
-- Returns the inviter and where we stand: `received` (the request is there), `friends` (we were
-- already, or I had asked the inviter myself, which the link answers), or `self` for my own link.
-- An unknown token or a block between us answers «not found» (P0002).
create or replace function public.accept_friend_invite(invite_token text)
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
  if exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.from_id = me and f.to_id = inviter) or (f.from_id = inviter and f.to_id = me))
  ) then
    return query select inviter, 'friends'::text;
    return;
  end if;
  update public.friend_requests
    set status = 'accepted', answered_at = now()
    where from_id = me and to_id = inviter and status = 'pending';
  if found then
    -- My request is answered by the link: the inviter has nothing left to answer.
    delete from public.notifications
      where recipient_id = inviter and actor_id = me and kind = 'friend_request'
        and read_at is null;
    return query select inviter, 'friends'::text;
    return;
  end if;
  insert into public.friend_requests (from_id, to_id) values (inviter, me)
    on conflict do nothing;
  return query select inviter, 'received'::text;
end;
$$;
