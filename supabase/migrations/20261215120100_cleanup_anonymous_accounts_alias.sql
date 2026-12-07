-- The set the cleanup deletes is named explicitly (`as abandoned(id)`): a bare `select id` from a
-- function that returns a set of uuids would resolve `id` to the outer `auth.users.id`. The first
-- version reached the development project for a few minutes before any job ran; the file before
-- this one is already corrected, so on a fresh database this replaces the function with itself.
create or replace function private.cleanup_anonymous_accounts(
  idle interval default interval '60 days',
  batch integer default 500
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  if idle < interval '30 days' then
    raise exception 'refusing to remove accounts idle for less than 30 days' using errcode = '22023';
  end if;
  delete from auth.users
   where id in (
     select abandoned.id
       from private.abandoned_anonymous_accounts(idle) as abandoned(id)
      limit batch
   );
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke execute on function private.cleanup_anonymous_accounts(interval, integer)
  from public, anon, authenticated;
