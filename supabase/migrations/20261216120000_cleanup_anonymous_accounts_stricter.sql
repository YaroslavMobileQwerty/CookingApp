-- The nightly cleanup removes only anonymous accounts that hold nothing (owner decision
-- 07.12.2026: «головне щоб не видалились случайно ті що з даними»). Besides the tables checked in
-- 20261215120000_ai_device_limits_and_cleanup.sql, an account is now kept when it has anything
-- in any other table that points at it, or a file in any storage bucket under its own folder.
-- Rows every account gets by itself (profile, preferences, push token, notifications to it) do
-- not count. AI requests count the same way as AI usage: only within the idle period.

create or replace function private.abandoned_anonymous_accounts(idle interval)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
    from auth.users u
   where u.is_anonymous
     and greatest(
           u.created_at,
           coalesce(u.last_sign_in_at, u.created_at),
           coalesce(u.updated_at, u.created_at),
           coalesce(
             (select max(greatest(s.updated_at, s.refreshed_at at time zone 'utc'))
                from auth.sessions s
               where s.user_id = u.id),
             u.created_at
           )
         ) < now() - idle
     and not exists (select 1 from public.recipes r where r.author_id = u.id)
     and not exists (select 1 from public.saved_recipes x where x.user_id = u.id)
     and not exists (select 1 from public.notes x where x.user_id = u.id)
     and not exists (select 1 from public.collections x where x.user_id = u.id)
     and not exists (select 1 from public.shopping_items x where x.user_id = u.id)
     and not exists (select 1 from public.subscriptions x where x.user_id = u.id)
     and not exists (select 1 from public.comments x where x.author_id = u.id)
     and not exists (select 1 from public.comment_likes x where x.user_id = u.id)
     and not exists (select 1 from public.cooked_photos x where x.author_id = u.id)
     and not exists (select 1 from public.cooked_photo_likes x where x.user_id = u.id)
     and not exists (
           select 1 from public.friend_requests x where x.from_id = u.id or x.to_id = u.id
         )
     and not exists (select 1 from public.friend_invites x where x.inviter_id = u.id)
     and not exists (
           select 1 from public.blocks x where x.blocker_id = u.id or x.blocked_id = u.id
         )
     and not exists (
           select 1 from public.reports x where x.reporter_id = u.id or x.target_user_id = u.id
         )
     and not exists (
           select 1 from storage.objects o
            where o.bucket_id in ('recipe-media', 'community-media', 'avatars')
              and (storage.foldername(o.name))[1] = u.id::text
         )
     and not exists (
           select 1 from public.ai_usage x
            where x.user_id = u.id and x.day > ((now() - idle) at time zone 'utc')::date
         )
     and not exists (
           select 1 from public.ai_requests x
            where x.user_id = u.id and x.created_at > now() - idle
         );
$$;

revoke execute on function private.abandoned_anonymous_accounts(interval)
  from public, anon, authenticated;
