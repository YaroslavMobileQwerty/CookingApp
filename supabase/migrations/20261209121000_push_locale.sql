-- Push locale (plan 4.3). A push is written on the server in the device's language, so the token
-- carries the app language it was registered with.

alter table public.push_tokens
  add column locale text not null default 'uk' check (locale in ('uk', 'en', 'de', 'pt'));

drop function public.register_push_token(text, text);

create function public.register_push_token(
  device_token text,
  device_platform text,
  device_locale text default 'uk'
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.push_tokens (token, user_id, platform, locale)
    values (device_token, (select auth.uid()), device_platform, device_locale)
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        locale = excluded.locale,
        updated_at = now();
$$;

revoke execute on function public.register_push_token(text, text, text) from public, anon;
grant execute on function public.register_push_token(text, text, text) to authenticated;
