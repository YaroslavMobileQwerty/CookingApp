-- Moderation (plan 4.1, docs/06-interactions/I-people.md, I6; docs/05-open-questions.md, question
-- 18): the AI check before a recipe becomes public, reports from people, blocking, and the queue a
-- person works through. Nothing here makes other people's recipes readable yet: that is 4.2, whose
-- read policy will require `moderation = 'approved'` and no block between the two people.

-- Where a recipe stands. `pending`: written or changed since the last check, public to no one but
-- its author. `approved`: passed the AI check. `rejected`: the AI check refused it. `hidden`: a
-- person took it down after reports; only the service role brings it back.
alter table public.recipes
  add column moderation text not null default 'pending'
    check (moderation in ('pending', 'approved', 'rejected', 'hidden'));

-- The base recipes were checked by people before they were loaded.
update public.recipes set moderation = 'approved' where author_id is null;

-- The app never sets the status. Every write it makes (as `authenticated`) sends the recipe back to
-- `pending`, except out of `hidden`, which stays hidden. The service role and the owner's own
-- functions below write the status they want.
create function public.guard_recipe_moderation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.moderation = 'hidden' then
    new.moderation := 'hidden';
  else
    new.moderation := 'pending';
  end if;
  return new;
end;
$$;

create trigger recipes_guard_moderation
  before insert or update on public.recipes
  for each row execute function public.guard_recipe_moderation();

-- A new set of tracks, ingredients and steps is a change too.
create or replace function public.replace_recipe_parts(
  target uuid,
  tracks jsonb,
  ingredients jsonb,
  steps jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_recipe_author(target) then
    raise exception 'not the author of recipe %', target using errcode = '42501';
  end if;

  delete from public.recipe_steps where recipe_id = target;
  delete from public.recipe_ingredients where recipe_id = target;
  delete from public.recipe_tracks where recipe_id = target;

  insert into public.recipe_tracks (recipe_id, id, position, kind, label)
  select target, t.id, t.position, t.kind, t.label
  from jsonb_to_recordset(tracks) as t(id text, position smallint, kind text, label text);

  insert into public.recipe_ingredients
    (recipe_id, id, position, product_id, name, amount, unit, "group", optional)
  select target, i.id, i.position, i.product_id, i.name, i.amount, i.unit, i."group",
    coalesce(i.optional, false)
  from jsonb_to_recordset(ingredients) as i(
    id text, position smallint, product_id text, name text, amount numeric, unit text,
    "group" text, optional boolean
  );

  insert into public.recipe_steps (
    recipe_id, id, position, track_id, title, text, photo, timer_label, ring_label,
    action_label, process, duration_sec, attention, heat, depends_on, reminders, ingredient_ids
  )
  select target, s.id, s.position, s.track_id, s.title, s.text, s.photo, s.timer_label,
    s.ring_label, s.action_label, s.process, s.duration_sec, s.attention, s.heat,
    coalesce(s.depends_on, '{}'), s.reminders, coalesce(s.ingredient_ids, '{}')
  from jsonb_to_recordset(steps) as s(
    id text, position smallint, track_id text, title text, text text, photo jsonb,
    timer_label text, ring_label text, action_label text, process text, duration_sec integer,
    attention text, heat jsonb, depends_on text[], reminders jsonb, ingredient_ids text[]
  );

  -- Through the guard above: back to `pending`, or still `hidden`.
  update public.recipes set moderation = 'pending' where id = target;
end;
$$;

revoke execute on function public.replace_recipe_parts(uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.replace_recipe_parts(uuid, jsonb, jsonb, jsonb) to authenticated;

-- The AI check's verdict (the `moderation` function, service role). Written only if the recipe has
-- not changed since the check read it, so a check never approves text it did not see; a hidden
-- recipe stays hidden. Returns the status the recipe has afterwards, null if there is no recipe.
create function public.set_recipe_moderation(
  target uuid,
  verdict text,
  seen_updated_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status text;
begin
  if verdict not in ('approved', 'rejected') then
    raise exception 'unknown verdict %', verdict using errcode = '22023';
  end if;
  update public.recipes
    set moderation = verdict
    where id = target and updated_at = seen_updated_at and moderation <> 'hidden';
  select moderation into current_status from public.recipes where id = target;
  return current_status;
end;
$$;

revoke execute on function public.set_recipe_moderation(uuid, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.set_recipe_moderation(uuid, text, timestamptz) to service_role;

-- I6 · Скарга. One report per person and thing: a second «Надіслати» on the same thing changes
-- the reason and the comment. The author is kept for the queue and for «Заблокувати автора».
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  target_kind text not null check (target_kind in ('recipe', 'comment', 'photo', 'profile')),
  target_id uuid not null,
  target_user_id uuid references auth.users (id) on delete set null,
  reason text not null
    check (reason in ('spam', 'offensive', 'dangerous', 'not_author', 'other')),
  comment text not null default '' check (char_length(comment) <= 500),
  status text not null default 'open' check (status in ('open', 'hidden', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- «інше» needs a comment (I6).
  check (reason <> 'other' or char_length(btrim(comment)) > 0),
  unique (reporter_id, target_kind, target_id)
);

create index reports_open_idx on public.reports (target_kind, target_id) where status = 'open';

create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

alter table public.reports enable row level security;

-- People see their own reports and nothing else. They write them only through `submit_report`.
create policy "reports: reporter reads own"
  on public.reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;
grant select, insert, update, delete on public.reports to service_role;

-- I6 «Надіслати». A report on a recipe names its author from the recipe itself; for the kinds that
-- come with 4.3 and 4.4 the app names the author. A second report on the same thing replaces the
-- first and opens it again, even after a decision. Returns the report id.
create function public.submit_report(
  kind text,
  target uuid,
  target_user uuid,
  report_reason text,
  report_comment text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reporter uuid := (select auth.uid());
  author uuid := target_user;
  report_id uuid;
begin
  if reporter is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if kind = 'recipe' then
    select r.author_id into author from public.recipes r where r.id = target;
  end if;
  insert into public.reports
    (reporter_id, target_kind, target_id, target_user_id, reason, comment)
  values (reporter, kind, target, author, report_reason, coalesce(report_comment, ''))
  on conflict (reporter_id, target_kind, target_id) do update
    set reason = excluded.reason,
        comment = excluded.comment,
        target_user_id = excluded.target_user_id,
        status = 'open'
  returning id into report_id;
  return report_id;
end;
$$;

revoke execute on function public.submit_report(text, uuid, uuid, text, text) from public, anon;
grant execute on function public.submit_report(text, uuid, uuid, text, text) to authenticated;

-- Blocking (I2, I6 «Заблокувати автора»). Both sides stop seeing each other's recipes and comments
-- once 4.2 and 4.4 read through `is_blocked_between`.
create table public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index blocks_blocked_id_idx on public.blocks (blocked_id);

alter table public.blocks enable row level security;

create policy "blocks: blocker reads own"
  on public.blocks for select to authenticated
  using ((select auth.uid()) = blocker_id);

create policy "blocks: blocker creates"
  on public.blocks for insert to authenticated
  with check ((select auth.uid()) = blocker_id);

create policy "blocks: blocker removes"
  on public.blocks for delete to authenticated
  using ((select auth.uid()) = blocker_id);

revoke all on public.blocks from anon, authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant select, insert, delete on public.blocks to service_role;

-- Whether the signed-in person and `other` blocked one another, in either direction. Security
-- definer: the blocked side cannot read the blocker's row, yet must not see the blocker either.
-- Moved to the `private` schema by 20261207121000_private_block_check.sql.
create function public.is_blocked_between(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = other)
       or (b.blocker_id = other and b.blocked_id = (select auth.uid()))
  );
$$;

revoke execute on function public.is_blocked_between(uuid) from public, anon;
grant execute on function public.is_blocked_between(uuid) to authenticated;

-- The queue a person works through (plan 4.1, the simplest form: this view in the Supabase table
-- editor, owner only). One row per reported thing with open reports, most reported first.
create view public.moderation_queue
with (security_invoker = true)
as
select
  r.target_kind,
  r.target_id,
  r.target_user_id,
  count(*) as open_reports,
  array_agg(distinct r.reason) as reasons,
  array_remove(array_agg(nullif(r.comment, '') order by r.created_at), null) as comments,
  min(r.created_at) as first_reported_at,
  max(r.created_at) as last_reported_at,
  rec.title as recipe_title,
  rec.moderation as recipe_moderation
from public.reports r
left join public.recipes rec on r.target_kind = 'recipe' and rec.id = r.target_id
where r.status = 'open'
group by r.target_kind, r.target_id, r.target_user_id, rec.title, rec.moderation
order by count(*) desc, min(r.created_at);

revoke all on public.moderation_queue from public, anon, authenticated;
grant select on public.moderation_queue to service_role;

-- The person's decision on a reported thing: `hide` takes a recipe down (other kinds follow with
-- 4.4) and closes its reports as `hidden`; `dismiss` closes them as `dismissed`. Run from the SQL
-- editor: select public.resolve_reports('recipe', '<id>', 'hide');
create function public.resolve_reports(kind text, target uuid, decision text)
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
  if decision = 'hide' and kind = 'recipe' then
    update public.recipes set moderation = 'hidden' where id = target;
  end if;
  update public.reports
    set status = case decision when 'hide' then 'hidden' else 'dismissed' end
    where target_kind = kind and target_id = target and status = 'open';
  get diagnostics closed = row_count;
  return closed;
end;
$$;

revoke execute on function public.resolve_reports(text, uuid, text) from public, anon, authenticated;
grant execute on function public.resolve_reports(text, uuid, text) to service_role;
