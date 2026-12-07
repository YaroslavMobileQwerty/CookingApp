-- Plan 2.2: per-field clocks for last-write-wins sync (docs/02-architecture.md, «Синхронізація
-- «спершу на пристрої»»), and an atomic replace of a recipe's parts.

-- For every field, when a device last changed it (ms since epoch). Written by the app together
-- with the fields it changes; the server only stores it.
alter table public.recipes add column field_clock jsonb not null default '{}';
alter table public.saved_recipes add column field_clock jsonb not null default '{}';
alter table public.notes add column field_clock jsonb not null default '{}';
alter table public.collections add column field_clock jsonb not null default '{}';
alter table public.collection_recipes add column field_clock jsonb not null default '{}';

-- The tracks, ingredients and steps of a recipe are one field, `parts`: a newer save replaces all
-- three at once. Runs as the caller, so row level security decides as for any other write.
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
end;
$$;

revoke execute on function public.replace_recipe_parts(uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.replace_recipe_parts(uuid, jsonb, jsonb, jsonb) to authenticated;
