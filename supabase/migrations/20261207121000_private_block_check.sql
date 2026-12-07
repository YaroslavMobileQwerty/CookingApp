-- `is_blocked_between` is for row level security only (4.2, 4.4). In `public` it was also an API
-- endpoint, through which anyone could ask whether a given person blocked them. The `private`
-- schema is not exposed by the API; policies still call it.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

alter function public.is_blocked_between(uuid) set schema private;

revoke execute on function private.is_blocked_between(uuid) from public, anon;
grant execute on function private.is_blocked_between(uuid) to authenticated, service_role;
