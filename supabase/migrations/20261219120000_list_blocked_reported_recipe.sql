-- I5 «Заблоковані» (owner decision 09.12.2026; docs/06-interactions/I-people.md): under a person
-- blocked from a recipe report, the list says which recipe it was. `list_blocked()` also returns
-- `reported_recipe_title`: the title of the latest recipe by that person the blocker reported
-- before blocking, or null when the block did not come from a recipe report. The recipe itself
-- is hidden from the blocker by RLS, so the title comes through this security definer function,
-- and only for the blocker's own reports.
--
-- The return type changes, so the function is dropped and created again with the same grants.

drop function public.list_blocked();

create function public.list_blocked()
returns table (
  id uuid,
  display_name text,
  avatar_path text,
  blocked_at timestamptz,
  reported_recipe_title text
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked_id, p.display_name, p.avatar_path, b.created_at, reported.title
  from public.blocks b
  left join public.profiles p on p.id = b.blocked_id
  left join lateral (
    select r.title
    from public.reports rp
    join public.recipes r on r.id = rp.target_id
    where rp.reporter_id = b.blocker_id
      and rp.target_kind = 'recipe'
      and rp.target_user_id = b.blocked_id
      and rp.created_at <= b.created_at
    order by rp.created_at desc
    limit 1
  ) reported on true
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$$;

revoke execute on function public.list_blocked() from public, anon;
grant execute on function public.list_blocked() to authenticated;
